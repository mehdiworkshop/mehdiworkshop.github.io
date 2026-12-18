const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ permissions: ['clipboard-read','clipboard-write'] });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  page.on('pageerror', e => errs.push('PAGEERR '+e.message));
  await page.goto('http://localhost:8099/index.html', { waitUntil: 'networkidle' });

  // reveal everything (cards start at opacity 0 until scrolled into view)
  await page.evaluate(() => document.querySelectorAll('.reveal').forEach(e => e.classList.add('in')));
  await page.waitForTimeout(300);

  const nCards = await page.$$eval('#portfolios .tcard', els => els.length);
  const imgOk = await page.$$eval('#portfolios .tcard img', els => els.map(i => i.complete && i.naturalWidth>0));
  const brokenImgs = imgOk.filter(x => !x).length;
  const modelsKeys = await page.evaluate(() => Object.keys(window.MODELS||{}).length);

  // click Copy on the first card and read clipboard back
  await page.click('#portfolios .tcard[data-model="m16-navy"] button.btn');
  await page.waitForTimeout(250);
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  const btnLabel = await page.$eval('#portfolios .tcard[data-model="m16-navy"] button.btn', b => b.textContent);
  const clipHasPrompt = clip.includes('INTERVIEW');
  const clipHasCode = clip.includes('<!DOCTYPE html>') && clip.includes('--- FIN DU MOD');

  console.log('cards            :', nCards);
  console.log('broken thumbnails:', brokenImgs);
  console.log('window.MODELS    :', modelsKeys, 'entries');
  console.log('copy btn label   :', JSON.stringify(btnLabel));
  console.log('clip length      :', clip.length);
  console.log('clip has prompt  :', clipHasPrompt);
  console.log('clip has code    :', clipHasCode);
  console.log('console errors   :', errs.length ? errs.slice(0,5) : 'none');
  await browser.close();
})();
