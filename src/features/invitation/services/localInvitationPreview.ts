import { getStoredWeddingData, type WeddingData } from "@/lib/dummy-data";
import { emptyInvitationExtras, loadInvitationExtras, type InvitationExtras } from "./invitationExtras";

/** Only expose browser-local extras when the current account owns this draft. */
export function extrasForCurrentDraft(wedding: WeddingData): InvitationExtras {
  if (typeof window === "undefined") return emptyInvitationExtras();
  const email = localStorage.getItem("sakinah_user_email");
  if (!email) return emptyInvitationExtras();
  const owned = getStoredWeddingData();
  if (!wedding.subdomain || owned.subdomain !== wedding.subdomain ||
    owned.groom.fullName !== wedding.groom.fullName || owned.bride.fullName !== wedding.bride.fullName) {
    return emptyInvitationExtras();
  }
  return loadInvitationExtras(email);
}
