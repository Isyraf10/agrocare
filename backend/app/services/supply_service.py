from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.entities import CropCycle, DistrictQuota, FarmPlot
from app.schemas.vertical_slice import CycleCreate, CycleOut, QuotaOut


def create_cycle(db: Session, payload: CycleCreate) -> CycleOut:
    plot = db.get(FarmPlot, payload.plot_id)
    if not plot:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Farm plot not found.")

    if payload.est_harvest_date < payload.plant_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Estimated harvest date must be on or after plant date.",
        )

    cycle = CropCycle(
        plot_id=plot.plot_id,
        crop_type=payload.crop_type.strip(),
        planted_tonnes=payload.planted_tonnes,
        plant_date=payload.plant_date,
        est_harvest_date=payload.est_harvest_date,
        cycle_status="ACTIVE",
    )
    db.add(cycle)

    # Update matching district quota if configured for this district & crop type.
    quota = db.scalar(
        select(DistrictQuota).where(
            func.lower(DistrictQuota.district) == plot.district.lower(),
            func.lower(DistrictQuota.crop_type) == payload.crop_type.strip().lower(),
        )
    )
    if quota:
        quota.current_planted_tonnes = round(quota.current_planted_tonnes + payload.planted_tonnes, 2)

    db.commit()
    db.refresh(cycle)

    return CycleOut(
        cycle_id=cycle.cycle_id,
        plot_id=cycle.plot_id,
        plot_name=plot.plot_name,
        district=plot.district,
        crop_type=cycle.crop_type,
        planted_tonnes=cycle.planted_tonnes,
        plant_date=cycle.plant_date,
        est_harvest_date=cycle.est_harvest_date,
        cycle_status=cycle.cycle_status,
        created_at=cycle.created_at,
    )


def list_cycles(db: Session) -> list[CycleOut]:
    rows = db.execute(
        select(CropCycle, FarmPlot)
        .join(FarmPlot, CropCycle.plot_id == FarmPlot.plot_id)
        .order_by(CropCycle.created_at.desc())
    ).all()
    return [
        CycleOut(
            cycle_id=cycle.cycle_id,
            plot_id=cycle.plot_id,
            plot_name=plot.plot_name,
            district=plot.district,
            crop_type=cycle.crop_type,
            planted_tonnes=cycle.planted_tonnes,
            plant_date=cycle.plant_date,
            est_harvest_date=cycle.est_harvest_date,
            cycle_status=cycle.cycle_status,
            created_at=cycle.created_at,
        )
        for cycle, plot in rows
    ]


def list_quotas(db: Session) -> list[QuotaOut]:
    quotas = db.scalars(select(DistrictQuota).order_by(DistrictQuota.district, DistrictQuota.crop_type)).all()
    results: list[QuotaOut] = []
    for quota in quotas:
        pct = (quota.current_planted_tonnes / quota.max_quota_tonnes * 100.0) if quota.max_quota_tonnes > 0 else 0.0
        results.append(
            QuotaOut(
                quota_id=quota.quota_id,
                officer_id=quota.officer_id,
                district=quota.district,
                crop_type=quota.crop_type,
                season=quota.season,
                max_quota_tonnes=quota.max_quota_tonnes,
                current_planted_tonnes=quota.current_planted_tonnes,
                utilization_percent=round(pct, 1),
            )
        )
    return results
