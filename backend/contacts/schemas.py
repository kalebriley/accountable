"""What the contact routes accept and return, and the checks on what's entered."""

import re
from datetime import datetime
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator

from backend.activities.schemas import Activity
from backend.core.fields import Entered, Name, OptionalText, blank_to_none
from backend.deals.schemas import Deal

Status = Literal["lead", "qualified", "customer"]


def _email(value: str | None) -> str | None:
    if value is not None and not re.fullmatch(r"[^@\s]+@[^@\s.]+(\.[^@\s.]+)+", value):
        raise ValueError("Enter an email address, such as sam@company.com")
    return value


Email = Annotated[str | None, AfterValidator(_email), BeforeValidator(blank_to_none)]


class ContactEdit(Entered):
    name: Name = ""
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: Status = "lead"


class NewContact(ContactEdit):
    name: Name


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


class ContactPage(Contact):
    deals: list[Deal]
    timeline: list[Activity]
