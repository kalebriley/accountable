"""What each route accepts and returns, and the checks on what's entered (spec 1.9)."""

import re
from datetime import date, datetime
from typing import Annotated, Any, Literal
from urllib.parse import urlsplit

from pydantic import AfterValidator, AwareDatetime, BaseModel, BeforeValidator, ConfigDict

from backend import clock

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityKind = Literal["note", "call", "email"]

LARGEST_VALUE = 1_000_000_000_000


def _name(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Enter a name")
    if len(value.strip()) > 200:
        raise ValueError("Use 200 characters or fewer")
    return value.strip()


def _description(value: Any) -> str:
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Enter a description")
    if len(value.strip()) > 5000:
        raise ValueError("Use 5,000 characters or fewer")
    return value.strip()


def _blank_to_none(value: Any) -> Any:
    if isinstance(value, str):
        return value.strip() or None
    return value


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


def _email(value: str | None) -> str | None:
    if value is not None and not re.fullmatch(r"[^@\s]+@[^@\s.]+(\.[^@\s.]+)+", value):
        raise ValueError("Enter an email address, such as sam@company.com")
    return value


def _website(value: str | None) -> str | None:
    if value is None:
        return None
    url = value if "://" in value else f"https://{value}"
    message = "Enter a web address, such as company.com"
    try:
        parts = urlsplit(url)
        host, _port = parts.hostname or "", parts.port
    except ValueError:
        raise ValueError(message) from None
    has_real_host = "." in host.strip(".") and not re.search(r"\s", url) and "@" not in parts.netloc
    if parts.scheme not in ("http", "https") or not has_real_host:
        raise ValueError(message)
    return url


def _not_in_the_future(value: datetime) -> datetime:
    if value > clock.now():
        raise ValueError("This can't be in the future")
    return value


Name = Annotated[str, BeforeValidator(_name)]
Description = Annotated[str, BeforeValidator(_description)]
OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]
Email = Annotated[str | None, AfterValidator(_email), BeforeValidator(_blank_to_none)]
Website = Annotated[str | None, AfterValidator(_website), BeforeValidator(_blank_to_none)]
OptionalDate = Annotated[date | None, BeforeValidator(_blank_to_none)]
DealValue = Annotated[int, BeforeValidator(_deal_value)]
Probability = Annotated[int, BeforeValidator(_probability)]
PastTime = Annotated[AwareDatetime, AfterValidator(_not_in_the_future)]


class Entered(BaseModel):
    """Something the user entered. The fields that were sent matter, so an unknown one is an error."""

    model_config = ConfigDict(extra="forbid")

    def sent(self) -> dict[str, Any]:
        return self.model_dump(exclude_unset=True)


# Edits have the same fields as a new record, all optional. The defaults are never used: `sent()`
# leaves out whatever wasn't sent.


class OrganizationEdit(Entered):
    name: Name = ""
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class NewOrganization(OrganizationEdit):
    name: Name


class ContactEdit(Entered):
    name: Name = ""
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: Status = "lead"


class NewContact(ContactEdit):
    name: Name


class DealEdit(Entered):
    name: Name = ""
    organization_id: int | None = None
    contact_id: int | None = None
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


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    created_at: datetime
    contact_count: int
    deal_count: int
    open_deal_count: int
    open_value: int


class Contact(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None
    status: Status
    created_at: datetime
    deal_count: int
    activity_count: int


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


class OrganizationPage(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class ContactPage(Contact):
    deals: list[Deal]
    timeline: list[Activity]


class DealPage(Deal):
    timeline: list[Activity]


class Month(BaseModel):
    month: date
    revenue: int
    deals: int


class OpenStage(BaseModel):
    stage: Stage
    value: int
    expected_revenue: float


class OpenPipeline(BaseModel):
    deals: int
    late: int
    value: int
    expected_revenue: float
    stages: list[OpenStage]


class FunnelStage(BaseModel):
    stage: Stage
    value: int
    share: float


class Dashboard(BaseModel):
    today: date
    months: list[Month]
    open_pipeline: OpenPipeline
    funnel: list[FunnelStage]
    follow_ups: list[Activity]
    recent_activity: list[Activity]
