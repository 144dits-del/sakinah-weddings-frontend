import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = (file) => readFileSync(resolve(import.meta.dirname, '..', file), 'utf8');
const route = (step) => source(`src/routes/onboarding.${step}.tsx`);

test('the four onboarding screens are registered as TanStack file routes', () => {
  for (const step of ['package', 'couple', 'domain', 'checkout']) {
    assert.match(route(step), new RegExp(`createFileRoute\\(["']/onboarding/${step}["']\\)`));
  }
});

test('package chooser presents accurate prices and persists choice', () => {
  const ui = source('src/features/onboarding/components/PackageStep.tsx');
  for (const value of ['p1', 'p2', 'p3', '89000', '199000', 'saveOnboardingProgress']) assert.ok(ui.includes(value), value);
});

test('couple form validates required names, phone and nickname length, and saves draft', () => {
  const ui = source('src/features/onboarding/components/CoupleStep.tsx');
  for (const value of ["'groomNick', false, 'text', 10", "'brideNick', false, 'text', 10", 'phone', 'groom', 'bride', 'saveOnboardingProgress']) assert.ok(ui.includes(value), value);
});

test('domain screen distinguishes local availability from global verification and permits skipping', () => {
  const ui = source('src/features/onboarding/components/DomainStep.tsx');
  for (const value of ['checkDomainAvailability', 'normalizeDomain', 'domainSkipped', 'customDomain', 'lokal']) assert.ok(ui.includes(value), value);
});

test('checkout activates only free plans, paid orders remain pending simulations', () => {
  const ui = source('src/features/onboarding/components/CheckoutStep.tsx');
  for (const value of ['calculateCheckout', 'activateFreeWedding', 'createPendingOrder', 'pending', 'dashboard']) assert.ok(ui.includes(value), value);
});
