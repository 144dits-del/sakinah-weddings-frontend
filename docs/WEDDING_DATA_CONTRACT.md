# Wedding data contract (current shape, proposed persistence)

> `WeddingData` is a TypeScript/browser-local draft, **not a database schema or public API** ([dummy-data.ts:29-37](../src/lib/dummy-data.ts)). Current readers merge JSON over `emptyWedding` without schema validation ([dummy-data.ts:93-128](../src/lib/dummy-data.ts)).

```ts
// Current UI shape; strings are not yet server validated.
type WeddingData = {
  subdomain: string;
  groom: { fullName: string; nickname: string; father: string; mother: string };
  bride: { fullName: string; nickname: string; father: string; mother: string };
  religion: string; timezone: string;
  akad: { date: string; start: string; end: string; venue: string; maps?: string };
  resepsi: { date: string; start: string; end: string; venue: string; maps?: string };
};
```

Use a stable server invitation ID, owner ID, revision/version, `draft | published | archived` state, timestamps, normalized unique slug, plan entitlement reference, and typed wedding fields. Keep date (`YYYY-MM-DD`), local start/end (`HH:mm`) and IANA timezone explicit; current `WIB` text is only a display value. Validate required fields at publication, allow incomplete drafts, and reject unsupported/unsafe URLs, oversized text and invalid date/time spans server-side. Owner writes require authenticated ownership and optimistic conflict handling; public reads return only published, active, safe fields (no private owner/payment data).

Current adapter `weddingToInvitation` maps couple and events, but duplicates `venue` into address; filters events without date and venue; hardcodes RSVP enabled, gift disabled, empty gallery/story and a music URL ([dummy-invitation.ts:100-146](../src/lib/dummy-invitation.ts)). `MobileFrame` consumes that adapter and resolves a theme/section registry ([MobileFrame.tsx:29-30](../src/components/preview/MobileFrame.tsx), [MobileFrame.tsx:115-153](../src/components/preview/MobileFrame.tsx)); audio is deliberately uninitialized ([MobileFrame.tsx:33-44](../src/components/preview/MobileFrame.tsx)). Dashboard RSVP toggle and gifts live in separate storage, not this adapter ([dashboard.tsx:251-265](../src/routes/dashboard.tsx)). Explicitly map each persisted feature into `InvitationData` rather than implying form saves automatically appear in preview.

Local `setStoredWeddingData` writes global and per-slug copies; public lookup only reads the **same browser** ([dummy-data.ts:130-144](../src/lib/dummy-data.ts)). A renamed slug can leave a stale copy. `/preview` accepts `invitationId` but reads global storage, so it is not ID-scoped ([preview.tsx:7-28](../src/routes/preview.tsx)). Invitation routes must resolve a public server record by validated host/slug/ID and return a real 404 or unpublished state. Guest display names may be in URLs, but RSVP records need server persistence and abuse protection; current RSVP form only updates component state ([RSVPForm.tsx:17-33](../src/components/sections/RSVPForm.tsx)).
