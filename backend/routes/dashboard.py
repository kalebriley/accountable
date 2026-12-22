from fastapi import APIRouter

from backend import dashboard
from backend.db import Db
from backend.schemas import Dashboard

router = APIRouter(prefix="/dashboard")


@router.get("", response_model=Dashboard)
def get_dashboard(db: Db):
    return dashboard.figures(db)
