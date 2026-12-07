from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.vertical_slice import QuotaOut
from app.services.supply_service import list_quotas

router = APIRouter(prefix="/quotas", tags=["quotas"])


@router.get("", response_model=list[QuotaOut])
def get_quotas_endpoint(db: Session = Depends(get_db)) -> list[QuotaOut]:
    return list_quotas(db)
