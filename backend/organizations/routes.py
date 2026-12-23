from fastapi import APIRouter

from backend.contacts import service as contacts
from backend.core.db import Db
from backend.core.fields import AgreedCounts, RecordId
from backend.deals import service as deals
from backend.organizations import service as organizations
from backend.organizations.schemas import NewOrganization, Organization, OrganizationEdit, OrganizationPage

router = APIRouter(prefix="/organizations")


@router.get("", response_model=list[Organization])
def list_organizations(db: Db):
    return organizations.list_all(db)


@router.post("", response_model=Organization, status_code=201)
def add_organization(entered: NewOrganization, db: Db):
    return organizations.get(db, organizations.add(db, entered.sent()))


@router.get("/{organization_id}", response_model=OrganizationPage)
def get_organization(organization_id: RecordId, db: Db):
    return {
        **organizations.get(db, organization_id),
        "contacts": contacts.list_all(db, organization_id=organization_id),
        "deals": deals.list_all(db, organization_id=organization_id),
    }


@router.patch("/{organization_id}", response_model=Organization)
def edit_organization(organization_id: RecordId, entered: OrganizationEdit, db: Db):
    organizations.edit(db, organization_id, entered.sent())
    return organizations.get(db, organization_id)


@router.delete("/{organization_id}", status_code=204)
def delete_organization(organization_id: RecordId, agreed: AgreedCounts, db: Db) -> None:
    organizations.remove(db, organization_id, agreed.sent())
