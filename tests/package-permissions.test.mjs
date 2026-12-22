import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canUseFeature,
  getEffectivePackage,
  setDemoPackageOverride,
  getDemoPackageOverride,
  calculateUpgradePrice,
  PACKAGE_CATALOG,
} from '../src/features/packages/packagePermissions.ts';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

test('canUseFeature respects package tier hierarchy', () => {
  // Sakinah (Free)
  assert.equal(canUseFeature('Sakinah', 'gallery_unlimited'), false);
  assert.equal(canUseFeature('Sakinah', 'bg_music'), true);
  assert.equal(canUseFeature('Sakinah', 'external_music'), false);
  assert.equal(canUseFeature('Sakinah', 'photo_slideshow'), false);
  assert.equal(canUseFeature('Sakinah', 'gift_registry'), true);
  assert.equal(canUseFeature('Sakinah', 'wishes'), true);
  assert.equal(canUseFeature('Sakinah', 'video_gallery'), false);
  assert.equal(canUseFeature('Sakinah', 'rsvp_unlimited'), false);
  assert.equal(canUseFeature('Sakinah', 'qr_rsvp'), false);
  assert.equal(canUseFeature('Sakinah', 'send_invitation'), true);
  assert.equal(canUseFeature('Sakinah', 'video_invitation'), false);

  // Mawaddah (Mid)
  assert.equal(canUseFeature('Mawaddah', 'gallery_unlimited'), true);
  assert.equal(canUseFeature('Mawaddah', 'bg_music'), true);
  assert.equal(canUseFeature('Mawaddah', 'photo_slideshow'), true);
  assert.equal(canUseFeature('Mawaddah', 'gift_registry'), true);
  assert.equal(canUseFeature('Mawaddah', 'wishes'), true);
  assert.equal(canUseFeature('Mawaddah', 'external_music'), true);
  assert.equal(canUseFeature('Mawaddah', 'video_gallery'), false);
  assert.equal(canUseFeature('Mawaddah', 'rsvp_unlimited'), false);
  assert.equal(canUseFeature('Mawaddah', 'qr_rsvp'), true);
  assert.equal(canUseFeature('Mawaddah', 'send_invitation'), true);
  assert.equal(canUseFeature('Mawaddah', 'love_story'), true);
  assert.equal(canUseFeature('Mawaddah', 'video_invitation'), false);
  assert.equal(canUseFeature('Mawaddah', 'custom_domain'), false);

  // Warahmah (VIP)
  assert.equal(canUseFeature('Warahmah', 'gallery_unlimited'), true);
  assert.equal(canUseFeature('Warahmah', 'bg_music'), true);
  assert.equal(canUseFeature('Warahmah', 'gift_registry'), true);
  assert.equal(canUseFeature('Warahmah', 'wishes'), true);
  assert.equal(canUseFeature('Warahmah', 'external_music'), true);
  assert.equal(canUseFeature('Warahmah', 'video_gallery'), true);
  assert.equal(canUseFeature('Warahmah', 'rsvp_unlimited'), true);
  assert.equal(canUseFeature('Warahmah', 'qr_rsvp'), true);
  assert.equal(canUseFeature('Warahmah', 'send_invitation'), true);
  assert.equal(canUseFeature('Warahmah', 'video_invitation'), true);
  assert.equal(canUseFeature('Warahmah', 'custom_domain'), true);
});

test('demo override remains browser-only and cannot grant effective premium access', () => {
  const oldStorage = globalThis.localStorage;
  const oldWindow = globalThis.window;
  globalThis.localStorage = createMockStorage();
  globalThis.window = { dispatchEvent: () => true };

  try {
    assert.equal(getEffectivePackage(), 'Sakinah');
    assert.equal(getDemoPackageOverride(), null);

    // Switch to demo Mawaddah
    setDemoPackageOverride('Mawaddah');
    assert.equal(getDemoPackageOverride(), 'Mawaddah');
    assert.equal(getEffectivePackage(), 'Sakinah');
    assert.equal(canUseFeature(getEffectivePackage(), 'bg_music'), true);

    // Switch to demo Warahmah
    setDemoPackageOverride('Warahmah');
    assert.equal(getEffectivePackage(), 'Sakinah');
    assert.equal(canUseFeature(getEffectivePackage(), 'video_invitation'), false);

    // Reset demo
    setDemoPackageOverride(null);
    assert.equal(getEffectivePackage(), 'Sakinah');
    assert.equal(getDemoPackageOverride(), null);
  } finally {
    globalThis.localStorage = oldStorage;
    globalThis.window = oldWindow;
  }
});

test('calculateUpgradePrice computes upgrade prices accurately', () => {
  assert.equal(calculateUpgradePrice('Sakinah', 'Mawaddah'), 89000);
  assert.equal(calculateUpgradePrice('Sakinah', 'Warahmah'), 199000);
  assert.equal(calculateUpgradePrice('Mawaddah', 'Warahmah'), 110000);
  assert.equal(calculateUpgradePrice('Warahmah', 'Warahmah'), 0);
});
