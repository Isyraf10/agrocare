from datetime import datetime, timezone

from fastapi import HTTPException, status
from geoalchemy2 import Geography
from sqlalchemy import cast, func, select
from sqlalchemy.orm import Session

from app.models.entities import CropCycle, FarmPlot, MilestoneLog
from app.schemas.vertical_slice import MilestoneCreate, MilestoneOut

GEOFENCE_TOLERANCE_METERS = 50.0
MAX_CAPTURE_AGE_SECONDS = 24 * 3600
MAX_FUTURE_SKEW_SECONDS = 300


def _is_fresh_capture(captured_at: datetime) -> bool:
    captured_utc = (
        captured_at.astimezone(timezone.utc)
        if captured_at.tzinfo is not None
        else captured_at.replace(tzinfo=timezone.utc)
    )
    age_seconds = (datetime.now(timezone.utc) - captured_utc).total_seconds()
    return -MAX_FUTURE_SKEW_SECONDS <= age_seconds <= MAX_CAPTURE_AGE_SECONDS


def create_milestone(db: Session, payload: MilestoneCreate) -> MilestoneOut:
    row = db.execute(
        select(CropCycle, FarmPlot).join(FarmPlot, CropCycle.plot_id == FarmPlot.plot_id).where(
            CropCycle.cycle_id == payload.cycle_id
        )
    ).first()
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Crop cycle not found.")

    cycle, plot = row
    point_geom = func.ST_SetSRID(func.ST_MakePoint(payload.longitude, payload.latitude), 4326)
    plot_geog = cast(FarmPlot.boundary_geom, Geography(srid=4326))
    point_geog = cast(point_geom, Geography(srid=4326))

    spatial = db.execute(
        select(
            func.ST_Contains(FarmPlot.boundary_geom, point_geom).label("within_polygon"),
            func.ST_DWithin(plot_geog, point_geog, GEOFENCE_TOLERANCE_METERS).label("within_tolerance"),
            func.ST_Distance(plot_geog, point_geog).label("distance_meters"),
        ).where(FarmPlot.plot_id == plot.plot_id)
    ).mappings().one()

    within_geofence = bool(spatial["within_polygon"] or spatial["within_tolerance"])
    distance_meters = round(float(spatial["distance_meters"] or 0.0), 2)
    within_freshness = _is_fresh_capture(payload.captured_at)

    verification_status = "VERIFIED" if (within_geofence and within_freshness) else "REJECTED_SPOOF_RISK"
    captured_utc = (
        payload.captured_at.astimezone(timezone.utc)
        if payload.captured_at.tzinfo is not None
        else payload.captured_at.replace(tzinfo=timezone.utc)
    )

    milestone = MilestoneLog(
        cycle_id=cycle.cycle_id,
        stage_name=payload.stage_name.strip(),
        photo_url=payload.photo_url,
        gps_location=point_geom,
        captured_at=captured_utc,
        is_offline_synced=payload.is_offline_synced,
        verification_status=verification_status,
    )
    db.add(milestone)
    db.commit()
    db.refresh(milestone)

    return MilestoneOut(
        milestone_id=milestone.milestone_id,
        cycle_id=milestone.cycle_id,
        plot_id=plot.plot_id,
        plot_name=plot.plot_name,
        crop_type=cycle.crop_type,
        stage_name=milestone.stage_name,
        photo_url=milestone.photo_url,
        latitude=payload.latitude,
        longitude=payload.longitude,
        captured_at=milestone.captured_at,
        is_offline_synced=milestone.is_offline_synced,
        verification_status=milestone.verification_status,
        distance_meters=distance_meters,
        within_geofence=within_geofence,
        within_freshness_window=within_freshness,
        created_at=milestone.created_at,
    )


def list_milestones(db: Session) -> list[MilestoneOut]:
    plot_geog = cast(FarmPlot.boundary_geom, Geography(srid=4326))
    point_geog = cast(MilestoneLog.gps_location, Geography(srid=4326))

    stmt = (
        select(
            MilestoneLog,
            CropCycle,
            FarmPlot,
            func.ST_Y(MilestoneLog.gps_location).label("latitude"),
            func.ST_X(MilestoneLog.gps_location).label("longitude"),
            func.ST_Distance(plot_geog, point_geog).label("distance_meters"),
            func.ST_DWithin(plot_geog, point_geog, GEOFENCE_TOLERANCE_METERS).label("within_tolerance"),
        )
        .join(CropCycle, MilestoneLog.cycle_id == CropCycle.cycle_id)
        .join(FarmPlot, CropCycle.plot_id == FarmPlot.plot_id)
        .order_by(MilestoneLog.captured_at.desc(), MilestoneLog.created_at.desc())
    )

    rows = db.execute(stmt).all()
    results: list[MilestoneOut] = []
    for milestone, cycle, plot, lat, lng, distance_m, within_tol in rows:
        age_at_sync = (milestone.created_at - milestone.captured_at).total_seconds()
        within_freshness = -MAX_FUTURE_SKEW_SECONDS <= age_at_sync <= MAX_CAPTURE_AGE_SECONDS
        results.append(
            MilestoneOut(
                milestone_id=milestone.milestone_id,
                cycle_id=milestone.cycle_id,
                plot_id=plot.plot_id,
                plot_name=plot.plot_name,
                crop_type=cycle.crop_type,
                stage_name=milestone.stage_name,
                photo_url=milestone.photo_url,
                latitude=float(lat),
                longitude=float(lng),
                captured_at=milestone.captured_at,
                is_offline_synced=milestone.is_offline_synced,
                verification_status=milestone.verification_status,
                distance_meters=round(float(distance_m or 0.0), 2),
                within_geofence=bool(within_tol),
                within_freshness_window=within_freshness,
                created_at=milestone.created_at,
            )
        )
    return results
