/**
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {launch} from 'puppeteer';

test(
  'a graph preview does not intercept the pointer, but a pinned card does',
  {timeout: 30000},
  async () => {
    const browser = await launch({headless: true, args: ['--remote-debugging-pipe']});
    try {
      const page = await browser.newPage();
      await page.goto(
        `http://localhost:${process.env.STORYBOOK_PORT}/iframe.html?id=project-dashboard-category-score-graph--interactive`,
        {waitUntil: 'domcontentloaded'}
      );
      await page.waitForSelector('.graph-hitbox');
      const hitboxes = await page.$$('.graph-hitbox');
      const box = await hitboxes[6].boundingBox();
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.waitForSelector('.hover-card--visible');
      assert.equal(
        await page.$eval('.hover-card', el => getComputedStyle(el).pointerEvents),
        'none'
      );

      const center = await page.$eval('.hover-card', el => {
        const rect = el.getBoundingClientRect();
        return {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2};
      });
      assert.equal(
        await page.evaluate(
          ({x, y}) => Boolean(document.elementFromPoint(x, y)?.closest('.hover-card')),
          center
        ),
        false
      );

      // Pin the selected build and verify that its link, not the graph, receives a click.
      await page.mouse.click(x, y);
      await page.waitForSelector('.hover-card--pinned');
      assert.equal(
        await page.$eval('.hover-card', el => getComputedStyle(el).pointerEvents),
        'auto'
      );
      const date = await page.$eval('.hover-card__date', el => el.textContent);
      await page.$eval('.hover-card__actions a:last-child', el => {
        el.addEventListener(
          'click',
          event => {
            event.preventDefault();
            window.__ciClicked = true;
          },
          {once: true}
        );
      });
      await page.click('.hover-card__actions a:last-child');
      await page.waitForFunction(() => window.__ciClicked === true);
      assert.equal(await page.$eval('.hover-card__date', el => el.textContent), date);

      await page.mouse.click(x, y);
      await page.waitForFunction(() => !document.querySelector('.hover-card--pinned'));
      await page.mouse.move(0, 0);
      await page.waitForFunction(() => !document.querySelector('.hover-card--visible'));
    } finally {
      await browser.close();
    }
  }
);
