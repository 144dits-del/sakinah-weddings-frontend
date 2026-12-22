# Checkout flow — mock warning and integration contract

> **No real checkout or settlement verification is implemented.** The dashboard modal calls itself “Integrasi API Midtrans & QRIS Instan” while displaying a fabricated QR panel and a bank-transfer panel ([dashboard.tsx:1970-1982](../src/routes/dashboard.tsx), [dashboard.tsx:2048-2103](../src/routes/dashboard.tsx)). Do not solicit real transfers through this mock UI; verify bank details and merchant ownership independently before displaying any live payment instructions.

Current upgrade entry sets `pendingPkg` and opens a modal ([dashboard.tsx:430-436](../src/routes/dashboard.tsx)). Clicking “Konfirmasi Pembayaran Selesai” waits two seconds then **unconditionally** writes paid package to local storage and a random transaction to `sakinah_admin_txs` ([dashboard.tsx:438-469](../src/routes/dashboard.tsx), [dashboard.tsx:2106-2124](../src/routes/dashboard.tsx)). The success screen asserts automatic verification ([dashboard.tsx:1994-2011](../src/routes/dashboard.tsx)); history tab contains a static paid invoice ([dashboard.tsx:1939-1967](../src/routes/dashboard.tsx)). Admin approval also mutates browser-local transactions/users and upgrades a hardcoded sample user ([admin.tsx:803-829](../src/routes/admin.tsx)). None proves payment.

## Required server sequence

1. Authenticated owner chooses a server-defined plan for an owned invitation. Server creates a unique order ID, immutable price/currency/plan snapshot, pending status, expiry and payment-provider checkout session. Return only client-safe payment instructions/token; never accept client amount or “paid” state.
2. Show provider checkout or real QR/VA instructions with explicit pending/cancel/expired states. Browser return URL is **not** settlement authority. Poll an authenticated order-status endpoint for UI updates.
3. Server verifies signed provider webhook (or independently queries provider), checks order ID, merchant account, amount/currency, status and replay/idempotency; transactionally marks paid once and grants the matching entitlement to the owner/invitation. Failed/expired orders never activate features. Refund/reversal policy needs explicit handling.
4. History reads server orders; admin actions require verified server-side role. Redact payment credentials and keep provider secret keys solely server-side. Remove simulated confirmation/QR and static “LUNAS” copy before live launch.

See [package rules](PACKAGE_RULES.md) for unresolved plan copy and [backend integration](BACKEND_INTEGRATION.md) for boundaries. No payment endpoint/provider configuration was validated in this audit.
