"""What the activity routes accept and return, and the checks on what's entered."""

from datetime import date, datetime
from typing import Annotated, Any, Literal

from pydantic import AfterValidator, AwareDatetime, BaseModel, BeforeValidator

from backend.core import clock
from backend.core.fields import Entered, OptionalDate
from backend.deals.stages import Stage

ActivityKind = Literal["note", "call", "email"]


def _description(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Enter a description")
    if len(value.strip()) > 5000:
        raise ValueError("Use 5,000 characters or fewer")
    return value.strip()


def _not_in_the_future(value: datetime) -> datetime:
    if value > clock.now():
        raise ValueError("This can't be in the future")
    return value


Description = Annotated[str, BeforeValidator(_description)]
PastTime = Annotated[AwareDatetime, AfterValidator(_not_in_the_future)]


class ActivityEdit(Entered):
    kind: ActivityKind = "note"
    description: Description = ""
    happened_at: PastTime = datetime.min
    follow_up_date: OptionalDate = None
    done: bool = False


class NewActivity(ActivityEdit):
    contact_id: int | None = None
    deal_id: int | None = None
    kind: ActivityKind
    description: Description
    happened_at: PastTime


class Activity(BaseModel):
    id: int
    kind: Literal["note", "call", "email", "stage_change"]
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    description: str
    from_stage: Stage | None
    to_stage: Stage | None
    happened_at: datetime
    follow_up_date: date | None
    done: bool
    overdue: bool
