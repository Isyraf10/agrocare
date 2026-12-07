from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.vertical_slice import MilestoneCreate, MilestoneOut
from app.services.milestone_service import create_milestone, list_milestones

router = APIRouter(prefix="/milestones", tags=["milestones"])


@router.get("", response_model=list[MilestoneOut])
def get_milestones_endpoint(db: Session = Depends(get_db)) -> list[MilestoneOut]:
    return list_milestones(db)


@router.post("", response_model=MilestoneOut, status_code=status.HTTP_201_CREATED)
def create_milestone_endpoint(payload: MilestoneCreate, db: Session = Depends(get_db)) -> MilestoneOut:
    return create_milestone(db, payload)


@router.post("/sync", response_model=MilestoneOut, status_code=status.HTTP_201_CREATED)
def sync_milestone_endpoint(payload: MilestoneCreate, db: Session = Depends(get_db)) -> MilestoneOut:
    synced_payload = payload.model_copy(update={"is_offline_synced": True})
    return create_milestone(db, synced_payload)
