import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
const source = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
test('premium cannot be granted by localStorage override', () => {
  const permission = source('../src/features/packages/packagePermissions.ts');
  assert.match(permission, /getEffectivePackage\(\)[\s\S]*?return "Sakinah"/);
  assert.doesNotMatch(permission.match(/export function getEffectivePackage\(\)[\s\S]*?\n\}/)?.[0] || '', /localStorage/);
});
test('billing uses authenticated owner and provider checkout, never local paid flags', () => {
  const billing = source('../src/routes/billing.tsx');
  assert.match(billing, /getPaymentAccount/);
  assert.match(billing, /startLiveCheckout/);
  assert.doesNotMatch(billing, /setStoredPackage|setDemoPackageOverride|createPendingOrder/);
});
test('real registration and login use Supabase auth', () => {
  assert.match(source('../src/routes/login.tsx'), /auth\.signInWithPassword/);
  assert.match(source('../src/routes/register.tsx'), /auth\.signUp/);
});
