import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { getStoredPackage, PACKAGE_STORAGE_KEY } from '../src/lib/dummy-data.ts';
import { adminApproveOrder, createCheckoutSession, getOrderById } from '../src/features/payments/paymentService.ts';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('browser-only order approval remains local simulation and never grants paid entitlement', async () => {
  const values = new Map();
  const previousStorage = globalThis.localStorage;
  const previousWindow = globalThis.window;
  globalThis.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
  globalThis.window = {};
  try {
    values.set('sakinah_user_email', 'owner@example.com');
    const { order } = await createCheckoutSession('owner@example.com', 'Mawaddah');
    assert.equal(order.status, 'pending');
    assert.equal(adminApproveOrder(order.id), false);
    assert.equal(getOrderById(order.id)?.status, 'pending');
    assert.equal(getOrderById(order.id)?.localOnly, true);
    assert.equal(getStoredPackage(), 'Sakinah');
    values.set(PACKAGE_STORAGE_KEY, 'Warahmah');
    assert.equal(getStoredPackage(), 'Sakinah');
  } finally {
    globalThis.localStorage = previousStorage;
    globalThis.window = previousWindow;
  }
});

test('dashboard does not advertise a fabricated paid invoice or actionable payment instructions', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.doesNotMatch(dashboard, /SKN-20260528-09|<Badge[^>]*>LUNAS<\/Badge>/);
  assert.doesNotMatch(dashboard, /0928340129|Integrasi API Midtrans & QRIS Instan|Konfirmasi Pembayaran Selesai/);
});

test('unconnected payment modal never solicits a transfer or promises automatic activation', () => {
  const modal = source('../src/features/payments/components/PaymentModal.tsx');
  assert.doesNotMatch(modal, /6281234567890|1234567890|0987654321|Paket akan aktif otomatis|Bukti Terkirim!/);
  assert.match(modal, /simulasi lokal/i);
});
