from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field


class PlotCreate(BaseModel):
    farmer_id: UUID | None = None
    plot_name: str = Field(min_length=2, max_length=150)
    district: str = Field(min_length=2, max_length=100)
    area_hectares: float | None = Field(default=None, gt=0)
    boundary_coordinates: list[list[float]] = Field(
        min_length=3,
        description="Polygon ring coordinates as [[lng, lat], ...] in WGS 84 (SRID 4326).",
    )


class PlotOut(BaseModel):
    plot_id: UUID
    farmer_id: UUID
    plot_name: str
    district: str
    area_hectares: float
    review_status: str
    boundary_coordinates: list[list[float]]
    centroid_lat: float
    centroid_lng: float
    created_at: datetime


class CycleCreate(BaseModel):
    plot_id: UUID
    crop_type: str = Field(min_length=2, max_length=100)
    planted_tonnes: float = Field(gt=0)
    plant_date: date
    est_harvest_date: date


class CycleOut(BaseModel):
    cycle_id: UUID
    plot_id: UUID
    plot_name: str
    district: str
    crop_type: str
    planted_tonnes: float
    plant_date: date
    est_harvest_date: date
    cycle_status: str
    created_at: datetime


class MilestoneCreate(BaseModel):
    cycle_id: UUID
    stage_name: str = Field(min_length=2, max_length=100)
    photo_url: str | None = None
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    captured_at: datetime
    is_offline_synced: bool = False


class MilestoneOut(BaseModel):
    milestone_id: UUID
    cycle_id: UUID
    plot_id: UUID
    plot_name: str
    crop_type: str
    stage_name: str
    photo_url: str | None
    latitude: float
    longitude: float
    captured_at: datetime
    is_offline_synced: bool
    verification_status: str
    distance_meters: float
    within_geofence: bool
    within_freshness_window: bool
    created_at: datetime


class QuotaOut(BaseModel):
    quota_id: UUID
    officer_id: UUID
    district: str
    crop_type: str
    season: str
    max_quota_tonnes: float
    current_planted_tonnes: float
    utilization_percent: float
