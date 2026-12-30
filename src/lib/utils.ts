import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Must match the SAKINAH_APP_ORIGIN secret: the server accepts saves from this host only.
export function getBaseDomain() {
  return "sakinah.studio";
}
