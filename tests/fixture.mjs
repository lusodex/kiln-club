import { createServer } from 'node:http';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
export async function fixture() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  process.env.ORIGIN = origin;
  process.env.KILN_DB = ':memory:';
  try {
    const { handler } = await import('../build/handler.js');
    server.on('request', handler);
    const browser = await chromium.launch({
      channel: process.env.KILN_BROWSER || 'msedge',
      headless: true
    });

    return {
      origin,
      browser,

      async close() {
        await browser.close();
        server.closeAllConnections();
        server.close();
      }
    };
  } catch (error) {
    server.close();
    throw error;
  }
}
export const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
export const text = (page, value) =>
  page.getByText(value, { exact: true }).first().waitFor({ state: 'visible' });
export async function load(page, url) {
  const response = await page.goto(url, { waitUntil: 'networkidle' });
  if (!response?.ok()) throw Error(await page.locator('body').innerText());
  await page.evaluate(() => document.fonts.ready);
}
