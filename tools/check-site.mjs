// Opens the production build on desktop and mobile and checks that the page
// loads without errors or missing files and that its controls work.
// Usage: npm run build && npm run test:site
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const server = await preview({
  preview: { host: '127.0.0.1', port: 5174, strictPort: true },
});
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
});
const failures = [];

async function check(label, viewport) {
  const mobile = label === 'mobile';
  const fail = (message) => failures.push(`${label}: ${message}`);
  const expect = (value, message) => value || fail(message);
  const context = await browser.newContext({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => fail(error.message));
  page.on('console', (entry) => {
    if (entry.type() === 'error') fail(entry.text());
  });
  page.on('response', (response) => {
    const type = response.headers()['content-type'] ?? '';
    // A missing file is answered with the page itself.
    const missing =
      /\.(webp|png|jpg|svg|glb|ktx2|wasm|woff2)$/.test(response.url()) &&
      type.includes('html');
    if (response.status() >= 400 || missing) fail(`missing ${response.url()}`);
  });
  await page.goto('http://127.0.0.1:5174/');
  await page.waitForFunction(() => {
    const { sceneReady, sceneError } = document.documentElement.dataset;
    return sceneReady || sceneError;
  });
  const scroll = () =>
    page.evaluate(
      () => document.querySelector('[data-lenis-wrapper]').scrollTop,
    );
  await page.waitForTimeout(1500);

  if (mobile) {
    const menu = page.locator('[data-navigation="mobile"] button');
    await menu.click();
    await page.waitForTimeout(1500);
    await page.click('#mobile-navigation a[href="/?section=pricing"]');
    await page.waitForTimeout(500);
    expect(
      (await menu.getAttribute('aria-expanded')) === 'false',
      'the menu stays open after a choice',
    );
  } else
    await page.click('[data-navigation="desktop"] a[href="/?section=pricing"]');
  await page.waitForTimeout(1000);
  expect((await scroll()) > 1000, 'the menu does not move the page');

  const question = page.locator('#faqs button').first();
  await question.scrollIntoViewIfNeeded();
  await question.click();
  expect(
    (await question.getAttribute('aria-expanded')) === 'true',
    'the first question does not open',
  );

  const dialog = page.getByRole('dialog');
  const triggers = page.locator('[data-demo]');
  expect((await triggers.count()) === 5, 'not all five projects have details');
  for (const trigger of await triggers.all()) {
    expect(!(await dialog.count()), 'a dialog is open too early');
    await trigger.evaluate((button) => button.click());
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
  }
  console.log(`${label} checked`);
  await context.close();
}

try {
  await Promise.all([
    check('desktop', { width: 1440, height: 900 }),
    check('mobile', { width: 390, height: 844 }),
  ]);
} catch (error) {
  failures.push(error.message);
} finally {
  await browser.close();
  await server.close();
}
if (failures.length) {
  console.error([...new Set(failures)].join('\n'));
  process.exit(1);
}
console.log('The site works on desktop and mobile.');
process.exit(0);
