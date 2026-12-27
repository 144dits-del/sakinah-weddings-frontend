import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { publicWedding, reservedSlugs } from "../supabase/functions/_shared/publication.ts";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const person = (fullName) => ({ fullName, nickname: "", father: "Ayah", mother: "Ibu" });
const event = { date: "2027-02-01", start: "09:00", end: "10:00", venue: "Masjid", maps: "" };
const draft = {
  subdomain: "lama",
  timezone: "WITA",
  religion: "Islam",
  mainEvent: "akad",
  groom: person("Raditya"),
  bride: person("Nurul"),
  akad: event,
  resepsi: event,
};

test("only listed fields become public", () => {
  const result = publicWedding(
    {
      ...draft,
      guests: [{ whatsapp: "0812" }],
      email: "couple@example.com",
      groom: { ...draft.groom, photoUrl: "data:image/jpeg;base64,x", phone: "0812" },
      akad: { ...event, notes: "privat" },
    },
    "radit-nurul",
  );
  assert.deepEqual(result, {
    subdomain: "radit-nurul",
    timezone: "WITA",
    mainEvent: "akad",
    groom: draft.groom,
    bride: draft.bride,
    akad: event,
    resepsi: event,
  });
});

test("malformed values are dropped and both names are required", () => {
  const result = publicWedding(
    { ...draft, mainEvent: "<b>", akad: null, resepsi: { venue: 42, maps: "x".repeat(5000) } },
    "a-b",
  );
  assert.equal("mainEvent" in result, false);
  assert.equal(result.akad.venue, "");
  assert.equal(result.resepsi.venue, "");
  assert.equal(result.resepsi.maps.length, 2000);
  for (const value of [null, [], {}, { ...draft, bride: person("  ") }]) {
    assert.equal(publicWedding(value, "a-b"), null);
  }
});

test("every top-level app page is a reserved address", () => {
  for (const file of readdirSync(new URL("../src/routes/", import.meta.url))) {
    const segment = file.split(".")[0];
    if (!file.endsWith(".tsx") || /^(\$|__root|index$)/.test(segment)) continue;
    assert.ok(reservedSlugs.has(segment), segment);
  }
});

test("guest pages hide sample content and browser data", () => {
  const invitation = read("../src/components/preview/BurgundyInvitation.tsx");
  for (const block of ["genz-player-widget", "genz-love-section", "genz-dresscode-card", "genz-hashtag-box"]) {
    assert.match(invitation, new RegExp(`\\{showDemoExtras && \\(\\s*<div className="${block}"`));
  }
  assert.match(read("../src/routes/$slug.tsx"), /tierOverride="Sakinah" embedded published/);
});
