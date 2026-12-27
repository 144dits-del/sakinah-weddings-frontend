import test from "node:test";
import assert from "node:assert/strict";
import { emptyWedding, getStoredWeddingData, setStoredWeddingData } from "../src/lib/dummy-data.ts";
import {
  openServerDraft,
  restoreServerDraft,
  saveServerDraft,
} from "../src/features/invitation/services/draftSync.ts";

const email = "couple@example.com";
const draft = (venue, extra = {}) => ({
  ...emptyWedding,
  subdomain: "radit-nurul",
  groom: { ...emptyWedding.groom, fullName: "Raditya" },
  bride: { ...emptyWedding.bride, fullName: "Nurul" },
  akad: { ...emptyWedding.akad, venue },
  ...extra,
});

function browser() {
  const map = new Map();
  globalThis.window = {};
  globalThis.localStorage = {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
  };
  localStorage.setItem("sakinah_user_email", email);
}

function server(rows = []) {
  const find = (slug) => {
    const row = rows.find((item) => item.slug === slug);
    if (!row) throw new Error("Not found");
    return structuredClone(row);
  };
  return {
    rows,
    list: async () => structuredClone(rows),
    get: async (slug) => find(slug),
    create: async (input) => {
      rows.push(JSON.parse(JSON.stringify(input)));
      return find(input.slug);
    },
    update: async (slug, input) => {
      rows.find((item) => item.slug === slug).wedding_data = JSON.parse(
        JSON.stringify(input.wedding_data),
      );
      return find(slug);
    },
  };
}

test("first save creates the row without photo data and later saves update it", async () => {
  browser();
  const api = server();
  setStoredWeddingData(
    draft("Masjid A", { groom: { ...draft("").groom, photoUrl: "data:image/jpeg;base64,xxx" } }),
  );
  assert.deepEqual(await openServerDraft(api, email), { status: "local-only", slug: null });
  assert.deepEqual(await saveServerDraft(api, email, null), {
    status: "synced",
    slug: "radit-nurul",
  });
  assert.equal(JSON.stringify(api.rows).includes("data:image"), false);
  setStoredWeddingData({
    ...getStoredWeddingData(),
    akad: { ...emptyWedding.akad, venue: "Masjid B" },
  });
  assert.equal((await openServerDraft(api, email)).status, "unsaved");
  assert.equal((await saveServerDraft(api, email, "radit-nurul")).status, "synced");
  assert.equal(api.rows[0].wedding_data.akad.venue, "Masjid B");
  assert.match(getStoredWeddingData().groom.photoUrl, /^data:image/);
});

test("a new browser receives the server draft", async () => {
  browser();
  const api = server([{ slug: "radit-nurul", wedding_data: draft("Masjid A") }]);
  assert.equal((await openServerDraft(api, email)).status, "synced");
  assert.equal(getStoredWeddingData().akad.venue, "Masjid A");
});

test("a server edit from elsewhere replaces an unchanged local draft and keeps local photos", async () => {
  browser();
  const api = server();
  setStoredWeddingData(
    draft("Masjid A", { bride: { ...draft("").bride, photoUrl: "data:photo" } }),
  );
  await saveServerDraft(api, email, null);
  api.rows[0].wedding_data.akad.venue = "Gedung C";
  assert.equal((await openServerDraft(api, email)).status, "synced");
  assert.equal(getStoredWeddingData().akad.venue, "Gedung C");
  assert.equal(getStoredWeddingData().bride.photoUrl, "data:photo");
});

test("diverged drafts are never overwritten without an explicit choice", async () => {
  browser();
  const api = server([{ slug: "radit-nurul", wedding_data: draft("Server") }]);
  setStoredWeddingData(draft("Lokal"));
  assert.equal((await openServerDraft(api, email)).status, "conflict");
  assert.equal((await saveServerDraft(api, email, "radit-nurul")).status, "conflict");
  assert.equal(api.rows[0].wedding_data.akad.venue, "Server");
  assert.equal(getStoredWeddingData().akad.venue, "Lokal");

  assert.equal((await saveServerDraft(api, email, "radit-nurul", true)).status, "synced");
  assert.equal(api.rows[0].wedding_data.akad.venue, "Lokal");

  api.rows[0].wedding_data.akad.venue = "Server 2";
  await restoreServerDraft(api, email, "radit-nurul");
  assert.equal(getStoredWeddingData().akad.venue, "Server 2");
});

test("an empty checkout row accepts the local draft and keeps its own address", async () => {
  browser();
  const api = server([{ slug: "alamat-server", wedding_data: {} }]);
  setStoredWeddingData(draft("Masjid A", { subdomain: "" }));
  assert.equal((await openServerDraft(api, email)).status, "unsaved");
  assert.equal((await saveServerDraft(api, email, "alamat-server")).status, "synced");
  assert.equal(api.rows[0].wedding_data.subdomain, "alamat-server");
  assert.equal(getStoredWeddingData().subdomain, "alamat-server");
});

test("failed or incomplete saves keep the local draft marked as unsaved", async () => {
  browser();
  const api = server();
  await assert.rejects(saveServerDraft(api, email, null), /nama mempelai/);
  setStoredWeddingData(draft("Masjid A", { subdomain: "" }));
  await assert.rejects(saveServerDraft(api, email, null), /nama alamat/);
  setStoredWeddingData(draft("Masjid A"));
  await saveServerDraft(api, email, null);
  setStoredWeddingData(draft("Masjid B"));
  await assert.rejects(
    saveServerDraft(
      {
        ...api,
        update: async () => {
          throw new Error("down");
        },
      },
      email,
      "radit-nurul",
    ),
    /down/,
  );
  assert.equal((await openServerDraft(api, email)).status, "unsaved");
  assert.equal(getStoredWeddingData().akad.venue, "Masjid B");
});
