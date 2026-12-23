import { useList, usePage, useSave } from "./queries";
import type { Organization, OrganizationPage } from "./types";

export const useOrganizations = () => useList<Organization>("organizations");
export const useOrganization = (id: string) => usePage<OrganizationPage>("organizations", id);
export const useSaveOrganization = () => useSave<Organization>("organizations");
