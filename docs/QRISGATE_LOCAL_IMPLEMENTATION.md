# QRISGate local integration — not deployed

Source of the provider request/response and webhook contract: [QRISGate REST API reference](https://qrisgate.web.id/docs), read 2026-11-15. No real payment was initiated. The application is **not production-ready** merely because the code builds.

## Policy encoded in the staged backend

- Sakinah is free with no expiration. There is no paid order or entitlement for Sakinah.
- Mawaddah costs IDR 89,000 and Warahmah IDR 199,000, independently for **each invitation**. The server-side catalog snapshots the full price; no account-wide paid tier and no prorated upgrade price.
- On a verified `payment.paid` event, the first paid term for an invitation lasts 30 days. Renewal of the same still-active tier extends 30 days from the existing expiration; renewal after expiration starts from the verified event. Mawaddah → Warahmah starts a fresh 30 days at the verified event and revokes the remaining Mawaddah term.
- A purchase of Mawaddah is rejected while Warahmah is active. A previously-created Mawaddah order paid late after a Warahmah upgrade is **not silently applied**; the webhook returns a non-success response for manual reconciliation/refund. This exceptional case needs an operational owner and refund process.
- The browser cannot write paid orders, payment events, or entitlements. The authenticated account endpoint uses owner-scoped RLS, while only server-side service-role RPCs create and reconcile orders. The return URL, local draft status, and browser package switches do not grant access.

## Files and flow

`supabase/migrations/20261115000000_qrisgate_subscriptions.sql` creates owner-scoped invitations, a price catalog, invitation-bound orders and entitlements, event deduplication, and the three service-role RPCs. `supabase/functions/sakinah-checkout` authenticates the Supabase user, accepts a tier and a persisted invitation UUID, gets the price from the catalog, calls QRISGate, and validates its checkout response. `supabase/functions/sakinah-webhook` verifies the raw-body HMAC, timestamp and delivery ID, then reconciles the event transactionally. The feature flag `SAKINAH_PAYMENTS_ENABLED` defaults to disabled for new checkout, not for existing webhook reconciliation. `src/routes/billing.tsx` selects a persisted invitation and displays server-backed orders and expiry. Neither a client amount nor an owner ID is accepted on checkout.

## Remaining work before payment enablement

1. Verify the **Sakinah Supabase project identity** and merchant integration, not just the LABDITS merchant identity. Never apply this migration to LABDITS by inference. Same merchant may mean a single merchant-level webhook destination; verify whether QRISGate can route callbacks for both apps, or install a server-side authenticated dispatcher keyed to the merchant's transaction/order. Do not overwrite a LABDITS webhook URL.
2. Implement and migrate **actual invitation content** and its owner binding in the database. Existing wedding drafts/public invitation rendering are localStorage-based; the new `sakinah_invitations` row currently only stores owner and slug. The billing UI intentionally has no button that turns a browser draft into a server-owned invitation. No paid checkout is available for ordinary local drafts. Connect real invitation creation/edit/publication, and gate every protected server operation and public rendering by the invitation's live entitlement, not by UI state.
3. Configure the Sakinah Edge Functions and server-only secrets (`QRISGATE_API_KEY`, `QRISGATE_WEBHOOK_SECRET`, `SAKINAH_APP_ORIGIN`) only after project and merchant verification; enable the payment flag last. Set the callback destination in the merchant dashboard only after resolving cross-app routing. Never put secrets in `VITE_` variables or Git.
4. Run the migration and authenticated/RLS/database-concurrency tests on an isolated local PostgreSQL/Supabase environment. The available local machine did not have PostgreSQL/Docker, so SQL execution and actual RPC idempotency are unverified. Exercise malformed/duplicate/out-of-order webhook deliveries, cross-owner invitations, failed/ambiguous provider creates, and renewal/upgrade timing. Test merchant webhooks end-to-end before accepting funds.
5. Add explicit provider order lookup/manual reconciliation for a provider checkout that succeeded but whose local transaction attachment failed, and an operational refund path for late downgrade payments. Do not blindly retry ambiguous creates. Review the legacy local onboarding and public invitation flow before launch.

Local verification: `node --test tests/*.test.mjs`, `npm run typecheck`, `npm run build`. The policy tests are source/contract tests, **not** an executed SQL migration or a real payment test. No migration, function, or frontend was deployed or pushed.
