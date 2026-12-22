import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('register starts onboarding instead of opening dashboard', () => {
  const register = source('../src/routes/register.tsx');
  assert.match(register, /\/onboarding\/package/);
  assert.doesNotMatch(register, /window\.location\.href = "\/dashboard"/);
});

test('login resumes local onboarding and does not grant admin by email', () => {
  const login = source('../src/routes/login.tsx');
  assert.match(login, /getNextOnboardingPath/);
  assert.doesNotMatch(login, /email\.trim\(\) === "dits144@gmail.com"/);
  assert.doesNotMatch(login, /sakinah_user_role", "admin"/);
});

test('dashboard blocks incomplete onboarding, never marks simulation as paid', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.match(dashboard, /getNextOnboardingPath/);
  assert.doesNotMatch(dashboard, /setStoredPackage\(pendingPkg\)/);
  assert.doesNotMatch(dashboard, /status: "success"[\s\S]{0,120}new Date/);
});

test('legacy wizard does not prefill strangers data', () => {
  const wizard = source('../src/routes/wizard.tsx');
  assert.doesNotMatch(wizard, /fullName: "adbi"/);
  assert.doesNotMatch(wizard, /subdomain: "di-ra"/);
});
