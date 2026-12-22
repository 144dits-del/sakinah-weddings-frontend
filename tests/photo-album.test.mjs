import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getWeddingAlbums,
  saveWeddingAlbums,
  getTotalPhotoCount,
  getAllPhotosFlat,
  getMaxPhotosForCurrentPackage,
} from '../src/features/media/services/albumService.ts';

function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test('albumService returns default albums and handles photo additions and counts', () => {
  const oldStorage = globalThis.localStorage;
  globalThis.localStorage = createMockStorage();
  globalThis.window = { dispatchEvent: () => true };

  try {
    const subdomain = 'radit-nurul';
    const albums = getWeddingAlbums(subdomain);
    assert.ok(albums.length >= 3);
    assert.equal(albums[0].name, 'Prewedding');

    // Add a photo to prewedding
    albums[0].photos.push({
      id: 'p_1',
      url: 'data:image/jpeg;base64,sample',
      caption: 'Sunset bersama',
      order: 1,
      createdAt: new Date().toISOString(),
    });

    saveWeddingAlbums(subdomain, albums);

    const reloaded = getWeddingAlbums(subdomain);
    assert.equal(reloaded[0].photos.length, 1);
    assert.equal(getTotalPhotoCount(reloaded), 1);

    const flat = getAllPhotosFlat(subdomain);
    assert.equal(flat.length, 1);
    assert.equal(flat[0].caption, 'Sunset bersama');
  } finally {
    globalThis.localStorage = oldStorage;
  }
});
