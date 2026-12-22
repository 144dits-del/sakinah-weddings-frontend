import { chromium } from 'playwright';

async function run() {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    headless: true
  });
  
  const page = await browser.newPage({ viewport: { width: 430, height: 932 } });
  
  await page.addInitScript(() => {
    const mockEmail = 'demo@sakinah.id';
    const mockWedding = {
      subdomain: 'radit-nabila',
      groom: {
        fullName: 'Raditya Dwi Putra',
        nickname: 'Radit',
        father: 'Bpk. Bambang',
        mother: 'Ibu Sri',
        photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500'
      },
      bride: {
        fullName: 'Nabila Az-Zahra',
        nickname: 'Nabila',
        father: 'Bpk. Hendra',
        mother: 'Ibu Rina',
        photoUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500'
      },
      religion: 'Islam',
      timezone: 'WIB',
      akad: {
        date: '2026-12-12',
        start: '08:00',
        end: '10:00',
        venue: 'Masjid Raya Al-Ikhlas',
        maps: 'https://maps.google.com'
      },
      resepsi: {
        date: '2026-12-12',
        start: '11:00',
        end: '14:00',
        venue: 'Grand Ballroom Hotel Mulia, Jakarta',
        maps: 'https://maps.google.com'
      }
    };
    localStorage.setItem('sakinah_user_email', mockEmail);
    localStorage.setItem(`sakinah_wedding_data_${encodeURIComponent(mockEmail)}`, JSON.stringify(mockWedding));
    localStorage.setItem('sakinah_wedding_data', JSON.stringify(mockWedding));
    localStorage.setItem('sakinah_current_wedding', JSON.stringify(mockWedding));
    localStorage.setItem('sakinah_albums_radit-nabila', JSON.stringify([
      {
        id: 'alb_prewedding',
        name: 'Prewedding',
        isDefault: true,
        photos: [
          { id: 'p1', url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800', caption: 'Sunset Moments' },
          { id: 'p2', url: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=800', caption: 'Sweet Memories' },
          { id: 'p3', url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800', caption: 'Cerita Berdua' },
          { id: 'p4', url: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=800', caption: 'Langkah Pertama' }
        ]
      }
    ]));
    localStorage.setItem(`sakinah_invitation_extras_${encodeURIComponent(mockEmail)}`, JSON.stringify({
      story: [
        { year: '2022', title: 'Pertama Bertemu', story: 'Berawal dari kedai kopi di Senopati.' }
      ],
      slides: [
        { id: '1', url: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800', caption: 'Prewedding 01' },
        { id: '2', url: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?w=800', caption: 'Prewedding 02' }
      ],
      videos: [],
      gift: {
        enabled: true,
        banks: [
          { bankName: 'BCA', accountNumber: '8410928391', accountHolder: 'Raditya Dwi Putra' },
          { bankName: 'Bank Mandiri', accountNumber: '1370019283741', accountHolder: 'Nabila Az-Zahra' }
        ],
        instructions: 'Konfirmasi kado via WhatsApp mempelai.'
      }
    }));
  });

  await page.goto('http://localhost:8080/preview', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  
  // 1. Capture Gen Z cover
  await page.screenshot({ path: 'D:/hermes/cache/scratch/preview_genz_cover.png' });
  console.log('Saved preview_genz_cover.png');

  // Click 'Buka Undangan'
  await page.locator('.burgundy-action').click();
  await page.waitForTimeout(800);
  
  // 2. Scroll Home down to view countdown and Tap-to-Love button
  await page.evaluate(() => {
    const scrollEl = document.querySelector('[data-testid="invitation-scroll"]');
    if (scrollEl) scrollEl.scrollTop = 380;
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'D:/hermes/cache/scratch/preview_genz_home_scrolled.png' });
  console.log('Saved preview_genz_home_scrolled.png');

  // 3. Click 'Acara' tab
  const tabs = page.locator('.burgundy-bottom-nav button');
  await tabs.nth(1).click();
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const scrollEl = document.querySelector('[data-testid="invitation-scroll"]');
    if (scrollEl) scrollEl.scrollTop = 550;
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'D:/hermes/cache/scratch/preview_genz_acara_updated.png' });
  console.log('Saved preview_genz_acara_updated.png');

  // 4. Click 'Galeri' tab
  await tabs.nth(2).click();
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const scrollEl = document.querySelector('[data-testid="invitation-scroll"]');
    if (scrollEl) scrollEl.scrollTop = 220;
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'D:/hermes/cache/scratch/preview_genz_galeri_updated.png' });
  console.log('Saved preview_genz_galeri_updated.png');

  // 5. Click 'RSVP' tab
  await tabs.nth(3).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'D:/hermes/cache/scratch/preview_genz_rsvp.png' });
  console.log('Saved preview_genz_rsvp.png');

  // 6. Test Aesthetic Switcher: Toggle to Royal Burgundy Classic
  const toggleBtn = page.locator('button:has-text("Sage Gen-Z")');
  await toggleBtn.click();
  await page.waitForTimeout(600);
  // Switch back to Home tab
  await tabs.nth(0).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'D:/hermes/cache/scratch/preview_toggled_classic.png' });
  console.log('Saved preview_toggled_classic.png');

  await browser.close();
}

run().catch(console.error);
