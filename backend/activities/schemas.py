"""What the activity routes accept and return, and the checks on what's entered."""

from datetime import UTC, date, datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, AwareDatetime, BaseModel

from backend.core import clock
from backend.core.fields import Entered, OptionalDate, RecordId, required_text
from backend.core.tables import ActivityKind
from backend.deals.stages import Stage


def _in_the_past(value: datetime) -> datetime:
    if value > clock.now():
        raise ValueError("This can't be in the future")
    try:
        return value.astimezone(UTC)
    except OverflowError:
        # In UTC, it would be before the year 1
        raise ValueError("Enter a date and time") from None


Description = Annotated[str, required_text("Enter a description", 5000)]
PastTime = Annotated[AwareDatetime, AfterValidator(_in_the_past)]


class ActivityEdit(Entered):
    kind: ActivityKind = "note"
    description: Description = ""
    happened_at: PastTime = datetime.min
    follow_up_date: OptionalDate = None
    done: bool = False


class NewActivity(ActivityEdit):
    contact_id: RecordId | None = None
    deal_id: RecordId | None = None
    kind: ActivityKind
    description: Description
    happened_at: PastTime


class Activity(BaseModel):
    id: int
    kind: ActivityKind | Literal["stage_change"]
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
