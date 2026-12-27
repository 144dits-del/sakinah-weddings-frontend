import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('overview does not display bare "Hai, &" and uses truthful couple greeting', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.doesNotMatch(dashboard, /Hai,\s*\{weddingData\.groom\.nickname\}\s*&\s*\{weddingData\.bride\.nickname\}/);
  assert.match(dashboard, /groomName|coupleGreeting|coupleName|Calon Pengantin|Calon Mempelai/);
});

test('overview clearly labels invitation as local browser draft without fake publish claims', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.match(dashboard, /Draft Lokal|Draf Lokal|Tersimpan Lokal/i);
  assert.doesNotMatch(dashboard, /Website Anda sudah dipublikasikan/i);
});

test('overview displays zero fabricated RSVPs and removes fake 42 guest count', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.doesNotMatch(dashboard, /42\s*<span[^>]*>tamu mengonfirmasi/);
  assert.doesNotMatch(dashboard, /Tersinkronisasi secara otomatis/);
  assert.match(dashboard, /0\s*tamu|Belum ada konfirmasi|0 konfirmasi/i);
});

test('overview handles domain conditionally without blank host or clickable public URL', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  // Subdomain should not be rendered unconditionally without checking if subdomain is present
  assert.doesNotMatch(dashboard, /<div[^>]*font-mono[^>]*>\s*\{weddingData\.subdomain\}\.\{getBaseDomain\(\)\}\s*<\/div>/);
  // Domain display must indicate pending status or unconfigured state
  assert.match(dashboard, /Belum diatur|Belum ada domain|Belum ditentukan|Pending/i);
  // Must not have a public clickable href to https://${weddingData.subdomain}
  assert.doesNotMatch(dashboard, /href=\{`https:\/\/\$\{weddingData\.subdomain\}/);
});

test('overview presents accurate package state and eliminates dummy upgrade offer', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.doesNotMatch(dashboard, /Penawaran Terbatas/);
  assert.doesNotMatch(dashboard, /Buka Paket Mawaddah/);
  assert.match(dashboard, /Paket\s*\{activePkg\}/);
});

test('overview displays wedding event date status truthfully', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.match(dashboard, /akad\.date|resepsi\.date/);
  assert.match(dashboard, /Tanggal Acara|Tanggal Pernikahan|Tanggal Belum Diatur|Tanggal Acara Belum Diatur/i);
});

test('overview provides editable shortcuts for core wedding settings', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.match(dashboard, /search=\{\{\s*tab:\s*(["'])Mempelai Pria\1\s*\}\}/);
  assert.match(dashboard, /search=\{\{\s*tab:\s*(["'])Informasi Acara\1\s*\}\}/);
  assert.match(dashboard, /search=\{\{\s*tab:\s*(["'])Pengaturan Umum\1\s*\}\}/);
});

test('dashboard preserves original imports and uses existing weddingData and activePkg', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  // Check that imports were not altered or newly added
  assert.match(dashboard, /import \{ createFileRoute, Link \} from "@tanstack\/react-router";/);
  assert.match(dashboard, /import \{ getBaseDomain \} from "@\/lib\/utils";/);
  assert.match(dashboard, /const data = getStoredWeddingData\(\);/);
  assert.match(dashboard, /weddingData\.groom/);
  assert.match(dashboard, /activePkg/);
});

test('saving couple names keeps the photo stored on the same person', () => {
  const dashboard = source('../src/routes/dashboard.tsx');
  assert.match(dashboard, /groom: \{ \.\.\.weddingData\.groom, fullName: groomFull/);
  assert.match(dashboard, /bride: \{ \.\.\.weddingData\.bride, fullName: brideFull/);
});
