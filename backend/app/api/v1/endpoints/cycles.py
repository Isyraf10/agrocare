from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.vertical_slice import CycleCreate, CycleOut
from app.services.supply_service import create_cycle, list_cycles

router = APIRouter(prefix="/cycles", tags=["cycles"])


@router.get("", response_model=list[CycleOut])
def get_cycles_endpoint(db: Session = Depends(get_db)) -> list[CycleOut]:
    return list_cycles(db)


@router.post("", response_model=CycleOut, status_code=status.HTTP_201_CREATED)
def create_cycle_endpoint(payload: CycleCreate, db: Session = Depends(get_db)) -> CycleOut:
    return create_cycle(db, payload)
