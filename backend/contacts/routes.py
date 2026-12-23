from fastapi import APIRouter

from backend.activities import service as activities
from backend.contacts import service as contacts
from backend.contacts.schemas import Contact, ContactEdit, ContactPage, NewContact
from backend.core.db import Db
from backend.core.fields import AgreedCounts, RecordId
from backend.deals import service as deals

router = APIRouter(prefix="/contacts")


@router.get("", response_model=list[Contact])
def list_contacts(db: Db):
    return contacts.list_all(db)


@router.post("", response_model=Contact, status_code=201)
def add_contact(entered: NewContact, db: Db):
    return contacts.get(db, contacts.add(db, entered.sent()))


@router.get("/{contact_id}", response_model=ContactPage)
def get_contact(contact_id: RecordId, db: Db):
    return {
        **contacts.get(db, contact_id),
        "deals": deals.list_all(db, contact_id=contact_id),
        "timeline": activities.contact_timeline(db, contact_id),
    }


@router.patch("/{contact_id}", response_model=Contact)
def edit_contact(contact_id: RecordId, entered: ContactEdit, db: Db):
    contacts.edit(db, contact_id, entered.sent())
    return contacts.get(db, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: RecordId, agreed: AgreedCounts, db: Db) -> None:
    contacts.remove(db, contact_id, agreed.sent())
