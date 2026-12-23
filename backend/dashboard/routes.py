from fastapi import APIRouter

from backend.core.db import Db
from backend.dashboard import service as dashboard
from backend.dashboard.schemas import Dashboard

router = APIRouter(prefix="/dashboard")


@router.get("", response_model=Dashboard)
def get_dashboard(db: Db):
    return dashboard.figures(db)
