# Onboarding flow — current vs target

> **Frontend-only mock, not a live onboarding service.** This is a handoff contract, not evidence of deployed auth, payment, or invitation hosting. Source references reflect the audited routes; coordinate with the concurrent UI implementation before treating them as final.

## Current path

1. `/register` collects name/email/password but submit only prevents default and redirects to `/dashboard`; it neither creates an account nor writes a session ([register.tsx:25-33](../src/routes/register.tsx)). Dashboard then checks `sakinah_user_email` and sends unauthenticated users to `/login` ([dashboard.tsx:172-184](../src/routes/dashboard.tsx)). **Registration appears to succeed but cannot complete onboarding.**
2. `/login` ignores the password after form validation, assigns `admin` for one hardcoded email and `user` otherwise, then writes identity/role into `localStorage` ([login.tsx:15-25](../src/routes/login.tsx)). No trusted session or server authorization exists in this path. `/admin` trusts the browser role ([admin.tsx:442-450](../src/routes/admin.tsx)).
3. Landing pricing cards all link to `/wizard` without carrying a package ID ([index.tsx:468-501](../src/routes/index.tsx)); `/wizard` starts with example couple/date/subdomain values, advances without validation, and displays a success URL but never saves `WeddingData` ([wizard.tsx:13-24](../src/routes/wizard.tsx), [wizard.tsx:118-140](../src/routes/wizard.tsx)). Dashboard and preview consequently read separate browser storage rather than wizard state.
4. `/dashboard` edits wedding fields via `getStoredWeddingData`/`setStoredWeddingData`, with many extra preferences stored under independent keys ([dashboard.tsx:208-285](../src/routes/dashboard.tsx), [dashboard.tsx:316-428](../src/routes/dashboard.tsx)). `/preview` loads local data and renders `MobileFrame`, not a public publication ([preview.tsx:22-49](../src/routes/preview.tsx)).

## Target state transitions (implementation needed)

`anonymous → account verified/authenticated → draft created → subdomain reserved → couple/event data saved → package selected → payment pending (if paid) → entitlement active after verified settlement → reviewed preview → explicitly published → publicly resolvable invitation`.

Persist each transition against an authenticated owner and stable invitation ID; show draft/pending/failed states truthfully. Free plan activation must still reserve the slug and create a durable draft. Back/refresh/relogin should resume saved state; never use an unverified payment button or wizard's success screen as publication. Server must atomically enforce slug uniqueness, ownership, plan entitlement, and publish readiness. The UI can perform early validation but cannot make these authoritative. See [mapping](ONBOARDING_DATA_MAPPING.md), [package rules](PACKAGE_RULES.md), [checkout](CHECKOUT_FLOW.md), and [backend integration](BACKEND_INTEGRATION.md).
