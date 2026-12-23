"""What the organization routes accept and return, and the checks on what's entered."""

import re
from datetime import datetime
from typing import Annotated
from urllib.parse import urlsplit

from pydantic import AfterValidator, BaseModel, BeforeValidator

from backend.contacts.schemas import Contact
from backend.core.fields import Entered, Name, OptionalText, blank_to_none
from backend.deals.schemas import Deal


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


Website = Annotated[str | None, AfterValidator(_website), BeforeValidator(blank_to_none)]


class OrganizationEdit(Entered):
    name: Name = ""
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class NewOrganization(OrganizationEdit):
    name: Name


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


class OrganizationPage(Organization):
    contacts: list[Contact]
    deals: list[Deal]
