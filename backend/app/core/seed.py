import uuid
from datetime import date, timedelta

from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.database import Base, SessionLocal, engine
from app.models.entities import CropCycle, DistrictQuota, FarmPlot, User

DEMO_FARMER_ID = uuid.UUID("11111111-1111-4111-8111-111111111111")
DEMO_OFFICER_ID = uuid.UUID("22222222-2222-4222-8222-222222222222")
DEMO_PLOT_ID = uuid.UUID("33333333-3333-4333-8333-333333333333")
DEMO_CYCLE_ID = uuid.UUID("44444444-4444-4444-8444-444444444444")


def initialize_database() -> None:
    """Ensure PostGIS extension, core tables, and idempotent demo records exist."""
    with engine.begin() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS postgis;"))
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        seed_demo_data(db)


def seed_demo_data(db: Session) -> None:
    farmer = db.get(User, DEMO_FARMER_ID)
    if not farmer:
        farmer = User(
            user_id=DEMO_FARMER_ID,
            full_name="Ahmad Petani",
            email="farmer@agrocare.local",
            phone="+60123456789",
            password_hash="demo-not-for-production",
            role="FARMER",
            district="Kuala Selangor",
            preferred_lang="ms",
            is_active=True,
        )
        db.add(farmer)

    officer = db.get(User, DEMO_OFFICER_ID)
    if not officer:
        officer = User(
            user_id=DEMO_OFFICER_ID,
            full_name="Pegawai Daerah Selangor",
            email="officer@agrocare.local",
            phone="+60198765432",
            password_hash="demo-not-for-production",
            role="DISTRICT_OFFICER",
            district="Kuala Selangor",
            preferred_lang="ms",
            is_active=True,
        )
        db.add(officer)

    db.flush()

    quota_count = db.scalar(select(func.count()).select_from(DistrictQuota)) or 0
    if quota_count == 0:
        db.add_all(
            [
                DistrictQuota(
                    officer_id=DEMO_OFFICER_ID,
                    district="Kuala Selangor",
                    crop_type="Cili",
                    season="2026-S1",
                    max_quota_tonnes=120.0,
                    current_planted_tonnes=18.5,
                ),
                DistrictQuota(
                    officer_id=DEMO_OFFICER_ID,
                    district="Kuala Selangor",
                    crop_type="Tembikai",
                    season="2026-S1",
                    max_quota_tonnes=200.0,
                    current_planted_tonnes=95.0,
                ),
                DistrictQuota(
                    officer_id=DEMO_OFFICER_ID,
                    district="Cameron Highlands",
                    crop_type="Pisang",
                    season="2026-S1",
                    max_quota_tonnes=150.0,
                    current_planted_tonnes=132.0,
                ),
                DistrictQuota(
                    officer_id=DEMO_OFFICER_ID,
                    district="Batu Pahat",
                    crop_type="Cili",
                    season="2026-S1",
                    max_quota_tonnes=100.0,
                    current_planted_tonnes=42.0,
                ),
            ]
        )

    plot = db.get(FarmPlot, DEMO_PLOT_ID)
    if not plot:
        # ~1.5 hectare rectangular plot in Kuala Selangor (WGS 84)
        sample_wkt = (
            "POLYGON((101.2480 3.3480, 101.2495 3.3480, "
            "101.2495 3.3490, 101.2480 3.3490, 101.2480 3.3480))"
        )
        plot = FarmPlot(
            plot_id=DEMO_PLOT_ID,
            farmer_id=DEMO_FARMER_ID,
            plot_name="Kebun Cili Blok A",
            district="Kuala Selangor",
            area_hectares=1.85,
            boundary_geom=func.ST_GeomFromText(sample_wkt, 4326),
            review_status="APPROVED",
        )
        db.add(plot)
        db.flush()

    cycle = db.get(CropCycle, DEMO_CYCLE_ID)
    if not cycle:
        today = date.today()
        db.add(
            CropCycle(
                cycle_id=DEMO_CYCLE_ID,
                plot_id=DEMO_PLOT_ID,
                crop_type="Cili",
                planted_tonnes=18.5,
                plant_date=today - timedelta(days=14),
                est_harvest_date=today + timedelta(days=75),
                cycle_status="ACTIVE",
            )
        )

    db.commit()
