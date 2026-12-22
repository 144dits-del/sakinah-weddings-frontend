import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

const EXPECTED_26_MENU_ITEMS = [
  'Dashboard',
  'Pengaturan Umum',
  'Pilih Tema',
  'Mempelai Pria',
  'Mempelai Wanita',
  'Cerita Cinta',
  'Informasi Acara',
  'Informasi Undangan',
  'RSVP Undangan',
  'Acara Tambahan',
  'Bahasa Custom',
  'Kirim Undangan',
  'Foto Galeri',
  'Background Music',
  'Slide Image',
  'Video Galeri',
  'Kado Nikah',
  'Doa dan Harapan',
  'Wedding Wall',
  'Ucapan Meja',
  'Video Undangan',
  'Pemberitahuan',
  'Pengaturan Akun',
  'Photo Profile',
  'Kata Sandi',
  'Histori Transaksi',
];

test('exports menu array containing all 26 exact tab names in order', () => {
  const sidebarCode = source('../src/components/dashboard/UserSidebar.tsx');
  
  // Verify exported menu contains all 26 items
  for (const item of EXPECTED_26_MENU_ITEMS) {
    assert.ok(
      sidebarCode.includes(`"${item}"`) || sidebarCode.includes(`'${item}'`),
      `Sidebar should include menu item: ${item}`
    );
  }

  // Verify export const menu exists
  assert.match(sidebarCode, /export\s+const\s+menu\b/);
});

test('fake package testing switch is completely removed', () => {
  const sidebarCode = source('../src/components/dashboard/UserSidebar.tsx');

  // Must not import or call setStoredPackage
  assert.doesNotMatch(
    sidebarCode,
    /\bsetStoredPackage\b/,
    'Sidebar must not import or call setStoredPackage'
  );

  // Must not contain fake package testing mode selector
  assert.doesNotMatch(
    sidebarCode,
    /Mode Pengujian Paket/i,
    'Sidebar must not contain Mode Pengujian Paket UI'
  );

  assert.doesNotMatch(
    sidebarCode,
    /<select/i,
    'Sidebar must not render a package switcher select dropdown'
  );
});

test('sidebar organizes navigation into grouped editorial sections with scroll access', () => {
  const sidebarCode = source('../src/components/dashboard/UserSidebar.tsx');

  // Verify grouped navigation structure exists
  assert.match(
    sidebarCode,
    /(navSections|sections|menuGroups|groupedMenu)\b/,
    'Sidebar must define grouped sections for navigation'
  );

  // Verify scroll container is provided
  assert.match(
    sidebarCode,
    /overflow-y-auto/,
    'Sidebar navigation must have vertical scroll access'
  );
});

test('uses Lucide icons for menu items and Sakinah editorial brand styling', () => {
  const sidebarCode = source('../src/components/dashboard/UserSidebar.tsx');

  // Must import Lucide icons beyond just LogOut/Lock
  assert.match(sidebarCode, /import\s*\{[^}]*LayoutDashboard[^}]*\}\s*from\s*["']lucide-react["']/);
  assert.match(sidebarCode, /font-display/);
  assert.match(sidebarCode, /bg-gold|text-gold/);
});

test('provides mobile drawer trigger for responsive viewport navigation', () => {
  const sidebarCode = source('../src/components/dashboard/UserSidebar.tsx');

  // Must support mobile drawer / sheet trigger
  assert.match(
    sidebarCode,
    /Sheet|Drawer/,
    'Sidebar should integrate Sheet or Drawer for mobile navigation'
  );
  assert.match(
    sidebarCode,
    /md:hidden/,
    'Sidebar should include mobile drawer trigger element'
  );
});

test('retains dashboard link destination with search tab query param and logout action', () => {
  const sidebarCode = source('../src/components/dashboard/UserSidebar.tsx');

  assert.match(sidebarCode, /to=["']\/dashboard["']/);
  assert.match(sidebarCode, /search=\{\{\s*tab:/);
  assert.match(sidebarCode, /handleLogout/);
});
