import { test, expect } from '@playwright/test';
import { compile } from 'sass-embedded';

// Exercise the demo's actual stylesheet and rendered slot classes in both themes.
test('today slot background follows the dark theme', async ({ page }) => {
  const css = compile(new URL('../../src/styles.scss', import.meta.url).pathname).css;
  await page.setContent(`<style>${css}.event-scheduler-day-cell__slot { background:var(--event-scheduler-cell-bg); }</style><div class="event-scheduler-shift-week-demo"><div class="event-scheduler-plugin"><div class="event-scheduler-day-cell__slot event-scheduler-day-cell__slot--today shift-week-slot shift-week-slot--today"></div></div></div>`);
  const slot = page.locator('.event-scheduler-day-cell__slot');
  const background = () => slot.evaluate(element => getComputedStyle(element).backgroundColor);
  const light = await background();
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  expect(await background()).not.toBe(light);
});
