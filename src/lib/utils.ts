import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// The only host that serves published invitations. Change it here once another domain is connected.
export function getBaseDomain() {
  return "sakinahweb.lovable.app";
}
