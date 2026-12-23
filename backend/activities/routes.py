from fastapi import APIRouter

from backend.activities import service as activities
from backend.activities.schemas import Activity, ActivityEdit, NewActivity
from backend.core.db import Db

router = APIRouter(prefix="/activities")


@router.post("", response_model=Activity, status_code=201)
def add_activity(entered: NewActivity, db: Db):
    return activities.get(db, activities.add(db, entered.sent()))


@router.patch("/{activity_id}", response_model=Activity)
def edit_activity(activity_id: int, entered: ActivityEdit, db: Db):
    activities.edit(db, activity_id, entered.sent())
    return activities.get(db, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, db: Db) -> None:
    activities.remove(db, activity_id)
