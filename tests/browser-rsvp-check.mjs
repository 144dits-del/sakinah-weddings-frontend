import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const baseUrl = process.env.QR_TEST_BASE_URL || 'http://127.0.0.1:4174';
const scenario = process.env.QR_TEST_SCENARIO || 'hadir';
const tier = scenario === 'mawaddah' ? 'Mawaddah' : 'Warahmah';
const route = scenario === 'sakinah' ? '/wedding/radit-nurul' : '/wedding/radit-nurul/farhan';

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('response', r => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
await page.addInitScript((tier) => {
  const wedding = { subdomain: 'radit-nurul', groom: {fullName:'Radit Pratama',nickname:'Radit',father:'Ahmad',mother:'Sari'}, bride:{fullName:'Nurul Aulia',nickname:'Nurul',father:'Hasan',mother:'Dewi'},religion:'Islam',timezone:'WIB',mainEvent:'resepsi',akad:{date:'2026-12-20',start:'08:00',end:'10:00',venue:'Masjid Agung'},resepsi:{date:'2026-12-20',start:'11:00',end:'14:00',venue:'Gedung Sasana'} };
  const now = new Date().toISOString();
  const guest = {id:'qa-guest-1',weddingId:'radit-nurul',name:'Farhan',slug:'farhan',whatsapp:'',category:'Teman',quota:2,invitationToken:'tok_qa_farhan',invitationCode:'INV-QAFARH',rsvpStatus:'Belum Konfirmasi',checkInStatus:'Belum Datang',createdAt:now};
  localStorage.setItem('sakinah_wedding_data_radit-nurul',JSON.stringify(wedding));
  localStorage.setItem('sakinah_guests_radit-nurul',JSON.stringify([guest]));
  localStorage.setItem('sakinah_demo_package_override',tier);
}, tier);
try {
  await page.goto(`${baseUrl}${route}`, {waitUntil:'domcontentloaded',timeout:25000});
  await page.waitForTimeout(3000);
  console.log('COVER', (await page.locator('body').innerText()).slice(0,350));
  await page.getByRole('button', {name:/Buka Undangan/i}).click();
  await page.waitForTimeout(500);
  const tabs = await page.locator('button').allTextContents();
  if (scenario === 'sakinah') {
    assert(!tabs.includes('RSVP'), 'Sakinah public link must not show RSVP');
    assert.equal(await page.getByTestId('rsvp-qr-ticket').count(),0);
    console.log('PASS Sakinah public: wishes only; no RSVP/QR');
  } else {
    await page.getByRole('button',{name:'RSVP',exact:true}).click();
    assert.equal(await page.getByTestId('rsvp-qr-ticket').count(),0,'QR must be absent before confirmation');
    if (scenario === 'absent') {
      await page.getByRole('button',{name:'Tidak Hadir'}).click();
      await page.getByRole('button',{name:'Kirim Konfirmasi Kehadiran'}).click();
      await page.getByTestId('rsvp-confirmed-absent').waitFor();
      assert.equal(await page.getByTestId('rsvp-qr-ticket').count(),0);
      await page.getByTestId('rsvp-cancel-btn').click();
      await page.getByLabel('Jumlah Tamu Hadir').fill('3');
    } else {
      await page.getByLabel('Jumlah Tamu Hadir').fill('4');
    }
    await page.getByRole('button',{name:'Kirim Konfirmasi Kehadiran'}).click();
    if (scenario === 'mawaddah') {
      await page.getByTestId('rsvp-confirmed-hadir').waitFor();
      assert.equal(await page.getByTestId('rsvp-qr-ticket').count(),0,'Mawaddah must not show QR');
      console.log('PASS Mawaddah: RSVP saved without QR');
    } else {
      await page.getByTestId('rsvp-qr-ticket').waitFor({timeout:10000});
      assert(await page.getByTestId('rsvp-qr-ticket').locator('svg').count()>0);
      assert.match(await page.getByTestId('rsvp-qr-ticket').innerText(),/TIKET QR CHECK-IN/);
      console.log(`PASS Warahmah ${scenario}: QR visible immediately after Hadir`);
    }
    const saved=await page.evaluate(() => JSON.parse(localStorage.getItem('sakinah_guests_radit-nurul'))[0]);
    assert.equal(saved.rsvpStatus,'Hadir');
    assert.equal(saved.rsvpAttendees,scenario==='absent'?3:4);
    assert.equal(await page.getByRole('button',{name:'Kirim Konfirmasi Kehadiran'}).count(),0,'Hadir is locked');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS browser errors: none');
} finally { await browser.close(); }
