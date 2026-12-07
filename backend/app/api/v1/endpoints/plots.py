from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.schemas.vertical_slice import PlotCreate, PlotOut
from app.services.plot_service import create_plot, list_plots

router = APIRouter(prefix="/plots", tags=["plots"])


@router.get("", response_model=list[PlotOut])
def get_plots_endpoint(db: Session = Depends(get_db)) -> list[PlotOut]:
    return list_plots(db)


@router.post("", response_model=PlotOut, status_code=status.HTTP_201_CREATED)
def create_plot_endpoint(payload: PlotCreate, db: Session = Depends(get_db)) -> PlotOut:
    return create_plot(db, payload)
