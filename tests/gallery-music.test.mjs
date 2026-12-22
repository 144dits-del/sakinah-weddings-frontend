import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
const playableAudio = resolve(dirname(fileURLToPath(import.meta.url)), '../public/audio/melodi-sakinah-original.wav');

test('original built-in audio is a real playable WAV asset, not a title-only mock', () => {
  assert.equal(existsSync(playableAudio), true);
  const data = readFileSync(playableAudio);
  assert.equal(data.toString('ascii', 0, 4), 'RIFF');
  assert.equal(data.toString('ascii', 8, 12), 'WAVE');
  assert.ok(data.length > 22050 * 2 * 10);
});
import {
  getWeddingAlbums, saveWeddingAlbums, validateAlbumUpload,
  getMaxPhotosForCurrentPackage,
} from '../src/features/media/services/albumService.ts';
import {
  getMusicSelection, saveMusicSelection, parseYouTubeVideoUrl,
  getEffectiveMusicSelection, builtinAudioUrl, DEFAULT_MUSIC, BUILTIN_AUDIO_URL,
} from '../src/features/media/services/musicService.ts';

function withStorage(run) {
  const previous = { window: globalThis.window, localStorage: globalThis.localStorage, CustomEvent: globalThis.CustomEvent };
  const items = new Map();
  globalThis.localStorage = {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: key => items.delete(key),
  };
  globalThis.window = { dispatchEvent() {} };
  globalThis.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options?.detail; } };
  try { run(items); } finally { Object.assign(globalThis, previous); }
}

test('default album drafts are independent; downgrade never erases stored photos', () => withStorage(() => {
  const first = getWeddingAlbums('one');
  first[0].photos.push({ id: 'p', url: 'data:image/jpeg;base64,eA==', order: 1, createdAt: 'now' });
  assert.equal(getWeddingAlbums('two')[0].photos.length, 0);
  assert.equal(saveWeddingAlbums('one', first), true);
  localStorage.setItem('sakinah_demo_package_override', 'Mawaddah');
  assert.equal(getMaxPhotosForCurrentPackage(), 10);
  localStorage.setItem('sakinah_demo_package_override', 'Sakinah');
  assert.equal(getMaxPhotosForCurrentPackage(), 10);
  assert.equal(getWeddingAlbums('one')[0].photos.length, 1);
}));

test('upload validation rejects invalid type, oversize, and free-tier overflow before processing', () => {
  assert.match(validateAlbumUpload([{ name: 'a.svg', type: 'image/svg+xml', size: 200 }], 0, 'Mawaddah'), /JPG/);
  assert.match(validateAlbumUpload([{ name: 'a.jpg', type: 'image/jpeg', size: 5 * 1024 * 1024 + 1 }], 0, 'Mawaddah'), /5 MB/);
  assert.match(validateAlbumUpload([{ name: 'a.jpg', type: 'image/jpeg', size: 1 }], 10, 'Sakinah'), /10 foto/);
  assert.equal(validateAlbumUpload([{ name: 'a.jpg', type: 'image/jpeg', size: 5 * 1024 * 1024 }], 100, 'Mawaddah'), null);
});

test('storage failures are reported, not treated as successful saves', () => withStorage(() => {
  localStorage.setItem = () => { throw new Error('quota'); };
  assert.equal(saveWeddingAlbums('one', getWeddingAlbums('one')), false);
}));

test('music drafts survive tier changes, but external song is effective only for Mawaddah and Warahmah', () => withStorage(() => {
  assert.deepEqual(getMusicSelection('one'), { kind: 'builtin', title: DEFAULT_MUSIC });
  assert.equal(builtinAudioUrl(getMusicSelection('one')), BUILTIN_AUDIO_URL);
  assert.equal(builtinAudioUrl({ kind: 'builtin', title: 'Beautiful - Instrumental' }), null);
  assert.equal(builtinAudioUrl({ kind: 'builtin', title: 'Tanpa Audio' }), null);
  assert.equal(saveMusicSelection('one', { kind: 'youtube', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }), true);
  assert.equal(getEffectiveMusicSelection('one', 'Warahmah').kind, 'youtube');
  assert.equal(getEffectiveMusicSelection('one', 'Mawaddah').kind, 'youtube');
  assert.equal(getEffectiveMusicSelection('one', 'Sakinah').kind, 'builtin');
  assert.equal(getMusicSelection('one').kind, 'youtube');
  assert.equal(getMusicSelection('two').kind, 'builtin');
}));

test('YouTube parser accepts only safe video URLs and never returns raw audio URLs', () => {
  assert.equal(parseYouTubeVideoUrl('https://youtu.be/dQw4w9WgXcQ?t=3'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(parseYouTubeVideoUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  assert.equal(parseYouTubeVideoUrl('https://youtube.com/shorts/dQw4w9WgXcQ'), null);
  assert.equal(parseYouTubeVideoUrl('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(parseYouTubeVideoUrl('javascript:alert(1)'), null);
});
