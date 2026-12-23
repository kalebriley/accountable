"""What the deal routes accept and return, and the checks on what's entered."""

from datetime import date, datetime
from typing import Annotated, Any

from pydantic import BaseModel, BeforeValidator

from backend.activities.schemas import Activity
from backend.core.fields import Entered, Name, OptionalDate, RecordId
from backend.deals.stages import Stage

LARGEST_VALUE = 1_000_000_000_000


def _whole_number(value: Any, message: str) -> int:
    if isinstance(value, bool) or not isinstance(value, int | float) or value != value // 1:
        raise ValueError(message)
    return int(value)


def _deal_value(value: Any) -> int:
    dollars = _whole_number(value, "Enter a value in whole dollars")
    if dollars < 0:
        raise ValueError("Enter 0 or more")
    if dollars > LARGEST_VALUE:
        raise ValueError("Enter a smaller value")
    return dollars


def _probability(value: Any) -> int:
    message = "Enter a whole number from 0 to 100"
    percent = _whole_number(value, message)
    if not 0 <= percent <= 100:
        raise ValueError(message)
    return percent


DealValue = Annotated[int, BeforeValidator(_deal_value)]
Probability = Annotated[int, BeforeValidator(_probability)]


class DealEdit(Entered):
    name: Name = ""
    organization_id: RecordId | None = None
    contact_id: RecordId | None = None
    stage: Stage = "New"
    value: DealValue = 0
    probability: Probability = 0
    close_date: OptionalDate = None


class NewDeal(DealEdit):
    name: Name
    stage: Stage
    value: DealValue


class DealMove(Entered):
    stage: Stage
    position: int


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    contact_email: str | None
    stage: Stage
    furthest_stage: Stage
    value: int
    probability: int
    expected_revenue: float | None
    close_date: date | None
    late: bool
    position: int
    created_at: datetime
    activity_count: int
    stage_change_count: int


class DealPage(Deal):
    timeline: list[Activity]
