# Package rules (UI snapshot; authoritative rules pending)

> **No server entitlement exists.** Browser package flags can be edited directly; do not enforce monetized access with the current frontend gate.

| Plan | Current displayed price | Current copy / gate |
| --- | ---: | --- |
| Sakinah | Rp0 | Landing data says “Gratis, selamanya,” free templates, subdomain, basic RSVP, 10 photos ([dummy-data.ts:55-58](../src/lib/dummy-data.ts)). |
| Mawaddah | Rp89.000 | Landing data says one-time payment, premium templates, custom subdomain, unlimited RSVP/gallery, music, gift and wedding wall. |
| Warahmah | Rp199.000 | Landing data says Mawaddah plus own `.com`, custom design, priority support, videos. |

The dashboard/sidebar currently gate `Cerita Cinta`, `Acara Tambahan`, `Bahasa Custom`, `Kirim Undangan`, `Background Music`, `Slide Image`, `Kado Nikah`, `Doa dan Harapan`, `Video Galeri`, `Wedding Wall`, `Ucapan Meja` at Mawaddah; `Video Undangan` at Warahmah ([dashboard.tsx:63-77](../src/routes/dashboard.tsx), [UserSidebar.tsx:35-49](../src/components/dashboard/UserSidebar.tsx)). **Copy and gate disagree:** `Video Galeri` is Mawaddah-gated but advertised in Warahmah; landing FAQ says free Sakinah lasts one month while pricing says forever ([index.tsx:62-68](../src/routes/index.tsx), [index.tsx:483-487](../src/routes/index.tsx)). Resolve product policy before checkout; do not assert any expiry or unlimited capacity as implemented.

Dashboard consults `getStoredPackage()` and local gate logic ([dashboard.tsx:208-210](../src/routes/dashboard.tsx), [dashboard.tsx:472-478](../src/routes/dashboard.tsx)); sidebar has a **visible test-mode plan switcher** that calls `setStoredPackage` directly ([UserSidebar.tsx:67-70](../src/components/dashboard/UserSidebar.tsx), [UserSidebar.tsx:96-115](../src/components/dashboard/UserSidebar.tsx)). Template premium blocking is likewise only a UI check ([dashboard.tsx:405-417](../src/routes/dashboard.tsx)). Server must own catalog/version/price, invitation or account entitlement, duration, limits, and every protected write/render decision. Free vs paid selection should never depend on display labels or untrusted local storage. Hide/remove test switcher for real users and replace mock claims with verified entitlements.
