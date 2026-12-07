import json
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.seed import DEMO_FARMER_ID
from app.models.entities import FarmPlot, User
from app.schemas.vertical_slice import PlotCreate, PlotOut


def _normalize_ring(coords: list[list[float]]) -> list[list[float]]:
    if len(coords) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Polygon requires at least 3 coordinate points.",
        )

    ring: list[list[float]] = []
    for pair in coords:
        if len(pair) != 2:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Each coordinate must be [longitude, latitude].",
            )
        lng, lat = float(pair[0]), float(pair[1])
        if not (-180.0 <= lng <= 180.0 and -90.0 <= lat <= 90.0):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Coordinates out of WGS 84 bounds.",
            )
        ring.append([lng, lat])

    if ring[0] != ring[-1]:
        ring.append(ring[0])

    if len(ring) < 4:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Closed polygon ring requires at least 4 points.",
        )

    return ring


def create_plot(db: Session, payload: PlotCreate) -> PlotOut:
    farmer_id: UUID = payload.farmer_id or DEMO_FARMER_ID
    farmer = db.get(User, farmer_id)
    if not farmer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Farmer user not found.")

    ring = _normalize_ring(payload.boundary_coordinates)
    geojson_str = json.dumps({"type": "Polygon", "coordinates": [ring]})

    validation_row = db.execute(
        text(
            """
            SELECT
                ST_IsValid(ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326)) AS is_valid,
                ST_IsValidReason(ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326)) AS reason,
                ST_Area(ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326)::geography) / 10000.0 AS area_ha,
                ST_Y(ST_Centroid(ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326))) AS centroid_lat,
                ST_X(ST_Centroid(ST_SetSRID(ST_GeomFromGeoJSON(:geojson), 4326))) AS centroid_lng
            """
        ),
        {"geojson": geojson_str},
    ).mappings().one()

    if not validation_row["is_valid"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid plot polygon geometry: {validation_row['reason']}",
        )

    computed_area = float(validation_row["area_ha"] or 0.0)
    if computed_area <= 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Plot polygon area must be greater than zero.",
        )

    area_hectares = round(payload.area_hectares if payload.area_hectares is not None else computed_area, 4)

    plot = FarmPlot(
        farmer_id=farmer_id,
        plot_name=payload.plot_name.strip(),
        district=payload.district.strip(),
        area_hectares=area_hectares,
        boundary_geom=func.ST_SetSRID(func.ST_GeomFromGeoJSON(geojson_str), 4326),
        review_status="PENDING",
    )
    db.add(plot)
    db.commit()
    db.refresh(plot)

    return PlotOut(
        plot_id=plot.plot_id,
        farmer_id=plot.farmer_id,
        plot_name=plot.plot_name,
        district=plot.district,
        area_hectares=plot.area_hectares,
        review_status=plot.review_status,
        boundary_coordinates=ring,
        centroid_lat=float(validation_row["centroid_lat"]),
        centroid_lng=float(validation_row["centroid_lng"]),
        created_at=plot.created_at,
    )


def list_plots(db: Session) -> list[PlotOut]:
    stmt = (
        select(
            FarmPlot,
            func.ST_AsGeoJSON(FarmPlot.boundary_geom).label("geojson"),
            func.ST_Y(func.ST_Centroid(FarmPlot.boundary_geom)).label("centroid_lat"),
            func.ST_X(func.ST_Centroid(FarmPlot.boundary_geom)).label("centroid_lng"),
        )
        .order_by(FarmPlot.created_at.desc())
    )
    rows = db.execute(stmt).all()
    results: list[PlotOut] = []
    for plot, geojson_raw, centroid_lat, centroid_lng in rows:
        parsed = json.loads(geojson_raw)
        ring = parsed["coordinates"][0]
        results.append(
            PlotOut(
                plot_id=plot.plot_id,
                farmer_id=plot.farmer_id,
                plot_name=plot.plot_name,
                district=plot.district,
                area_hectares=plot.area_hectares,
                review_status=plot.review_status,
                boundary_coordinates=ring,
                centroid_lat=float(centroid_lat),
                centroid_lng=float(centroid_lng),
                created_at=plot.created_at,
            )
        )
    return results
