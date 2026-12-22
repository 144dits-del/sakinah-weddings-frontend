import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../src/features/packages/components/PackageUpgradeModal.tsx', import.meta.url), 'utf8');
test('upgrade entry never advertises proration, lifetime entitlement or simulated success', () => {
  assert.doesNotMatch(source, /calculateUpgradePrice|handleSimulatePayment|setTimeout\(|Sekali bayar untuk selamanya|Lanjut Pembayaran Simulasi/);
  assert.match(source, /href="\/billing"/);
  assert.match(source, /30 hari/);
});