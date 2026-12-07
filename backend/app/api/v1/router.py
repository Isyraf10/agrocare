from fastapi import APIRouter

from app.api.v1.endpoints import cycles, milestones, plots, quotas

api_router = APIRouter()
api_router.include_router(plots.router)
api_router.include_router(cycles.router)
api_router.include_router(milestones.router)
api_router.include_router(quotas.router)
