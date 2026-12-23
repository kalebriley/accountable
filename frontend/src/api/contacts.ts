import { useList, usePage, useSave } from "./queries";
import type { Contact, ContactPage } from "./types";

export const useContacts = () => useList<Contact>("contacts");
export const useContact = (id: string) => usePage<ContactPage>("contacts", id);
export const useSaveContact = () => useSave<Contact>("contacts");
