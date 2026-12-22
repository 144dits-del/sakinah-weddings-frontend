import { canUseFeature, PACKAGE_CATALOG, type PackageTier } from "../../features/packages/packagePermissions.ts";

/** A single presentation plan for the burgundy invitation; entitlement stays centralized. */
export function v195Sections(tier: PackageTier, photoCount: number) {
  return {
    sections: [
      "opening", "couple", "events",
      ...(canUseFeature(tier, "love_story") ? ["love-story"] : []),
      "gallery", "rsvp",
      ...(canUseFeature(tier, "gift_registry") ? ["gift"] : []),
      "footer",
    ],
    maxPhotos: Math.min(Math.max(0, photoCount), PACKAGE_CATALOG[tier].maxPhotos),
  };
}
