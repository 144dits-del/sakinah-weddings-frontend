import assert from 'node:assert/strict';
import test from 'node:test';
import ExcelJS from 'exceljs';
import { getGuests } from '../src/features/guests/services/guestService.ts';
import { exportGuestLinksCsv, guestLink, importGuestRows, parseGuestExcel } from '../src/features/guests/services/guestImport.ts';

const storage = () => {
  const map = new Map();
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), removeItem: (key) => map.delete(key) };
};

test('Excel upload creates individual links, skips duplicate rows and preserves existing tokens', async () => {
  const previousWindow = globalThis.window;
  const previousStorage = globalThis.localStorage;
  globalThis.window = { dispatchEvent: () => true };
  globalThis.localStorage = storage();
  try {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Tamu');
    sheet.addRow(['Nama', 'WhatsApp', 'Alamat', 'Kuota']);
    sheet.addRow(['Nadia', '0812345678', 'Jakarta', 2]);
    sheet.addRow(['Fajar', '0812555555', 'Bandung', 1]);
    sheet.addRow(['Nadia', '0812345678', 'Jakarta', 2]);
    const file = new File([await workbook.xlsx.writeBuffer()], 'tamu.xlsx');
    const parsed = await parseGuestExcel(file);
    assert.equal(parsed.length, 3);
    const result = importGuestRows('contoh-pasangan', parsed);
    assert.equal(result.added, 2);
    assert.equal(result.skipped, 1);
    assert.notEqual(result.guests[0].invitationToken, result.guests[1].invitationToken);
    const firstToken = result.guests[0].invitationToken;
    const repeat = importGuestRows('contoh-pasangan', parsed);
    assert.equal(repeat.added, 0);
    assert.equal(getGuests('contoh-pasangan').find((g) => g.name === 'Nadia').invitationToken, firstToken);
    assert.equal(guestLink('http://localhost:5198', result.guests[0]), `http://localhost:5198/invite/${firstToken}`);
    const csv = exportGuestLinksCsv(result.guests, 'http://localhost:5198');
    assert.match(csv, /Nama,WhatsApp,Alamat,Link Undangan/);
    assert.match(csv, /Nadia/);
    assert.match(csv, /Fajar/);
  } finally {
    globalThis.window = previousWindow;
    globalThis.localStorage = previousStorage;
  }
});

test('Excel parser rejects missing name header', async () => {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Tamu');
  sheet.addRow(['Alamat']);
  sheet.addRow(['Jakarta']);
  const file = new File([await workbook.xlsx.writeBuffer()], 'tamu.xlsx');
  await assert.rejects(parseGuestExcel(file), /Kolom 'Nama'/);
});
