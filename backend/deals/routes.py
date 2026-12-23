from fastapi import APIRouter

from backend.activities import service as activities
from backend.core.db import Db
from backend.core.fields import AgreedCounts, RecordId
from backend.deals import service as deals
from backend.deals.schemas import Deal, DealEdit, DealMove, DealPage, NewDeal

router = APIRouter(prefix="/deals")


@router.get("", response_model=list[Deal])
def list_deals(db: Db):
    return deals.list_all(db)


@router.post("", response_model=Deal, status_code=201)
def add_deal(entered: NewDeal, db: Db):
    return deals.get(db, deals.add(db, entered.sent()))


@router.get("/{deal_id}", response_model=DealPage)
def get_deal(deal_id: RecordId, db: Db):
    return {**deals.get(db, deal_id), "timeline": activities.deal_timeline(db, deal_id)}


@router.patch("/{deal_id}", response_model=Deal)
def edit_deal(deal_id: RecordId, entered: DealEdit, db: Db):
    deals.edit(db, deal_id, entered.sent())
    return deals.get(db, deal_id)


@router.post("/{deal_id}/move", response_model=list[Deal])
def move_deal(deal_id: RecordId, entered: DealMove, db: Db):
    return deals.move(db, deal_id, entered.stage, entered.position)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: RecordId, agreed: AgreedCounts, db: Db) -> None:
    deals.remove(db, deal_id, agreed.sent())
