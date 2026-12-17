/** @jest-environment jsdom */

/**
 * @license Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */

import * as path from 'path';
import {setImmediate} from 'timers';
import {ReadableStream} from 'stream/web';
import * as v8 from 'v8';
import {PNG} from 'pngjs';
import initStoryshots_ from '@storybook/addon-storyshots';
import {imageSnapshot} from '@storybook/addon-storyshots-puppeteer';

const MAX_SCREENSHOT_CHUNK_HEIGHT = 8000;

global.setImmediate = setImmediate;
// jsdom lacks Web Streams and structuredClone globals needed by puppeteer v26+.
// @ts-expect-error - jsdom global type doesn't match Node's ReadableStream.
global.ReadableStream = ReadableStream;
if (!global.structuredClone) {
  global.structuredClone = val => v8.deserialize(v8.serialize(val));
}

let initStoryshots = initStoryshots_;

if (process.env.CI && require('os').platform() !== 'darwin') {
  initStoryshots = () => {
    describe('Storyshots', () => {
      it.skip('disabled in travis on non-mac for subtle font rendering issues', () => {
        expect(true).toBe(false);
      });
    });
  };
}

// TODO: We need to migrate away from this.
// https://storybook.js.org/docs/writing-tests/storyshots-migration-guide

/** @type {import('puppeteer').Browser|undefined} */
let browser;

initStoryshots({
  configPath: path.join(__dirname, '../../.storybook'),
  suite: 'Image Storyshots',
  // Use a storyKindRegex as an `.only`-like filter on the "Image Storyshots" tests.
  // storyKindRegex: /Graph/,
  test: imageSnapshot({
    getCustomBrowser: async () => {
      const puppeteer = require('puppeteer');
      browser = await puppeteer.launch({
        headless: true,
        // Avoids "ws does not work in the browser. Browser clients must use the native WebSocket object".
        args: ['--remote-debugging-pipe'],
      });
      return browser;
    },
    storybookUrl: `http://localhost:${process.env.STORYBOOK_PORT}`,
    beforeScreenshot: async page => {
      // The browser is reused, so set the viewport back to a good default.
      await page.setViewport({width: 800, height: 600});

      // wait for the webfont request to avoid flakiness with webfont display
      await page.waitForNetworkIdle();
      // wait more for good measure.
      await new Promise(r => setTimeout(r, 2000));

      const dimensions = await page.evaluate(() => {
        // Note: #storybook-root is made by storybook, #storybook-test-root is made by us in preview.jsx
        // #storybook-root > #storybook-test-root > some_element_being_tested
        const elements = [...document.querySelectorAll('#storybook-root, #storybook-root *')];
        return {
          width: Math.ceil(Math.max(...elements.map(e => e.clientWidth))),
          height: Math.ceil(Math.max(...elements.map(e => e.clientHeight))),
        };
      });
      await page.setViewport({
        width: dimensions.width,
        height: Math.min(dimensions.height, MAX_SCREENSHOT_CHUNK_HEIGHT),
      });
      await page.evaluate(() => new Promise(r => window.requestAnimationFrame(r)));
      await page.waitForNetworkIdle();

      if (dimensions.height > MAX_SCREENSHOT_CHUNK_HEIGHT) {
        return /** @type {any} */ ({
          screenshot: async () => {
            const outPng = new PNG({width: dimensions.width, height: dimensions.height});
            for (let y = 0; y < dimensions.height; y += MAX_SCREENSHOT_CHUNK_HEIGHT) {
              const chunkHeight = Math.min(MAX_SCREENSHOT_CHUNK_HEIGHT, dimensions.height - y);
              const chunkBuffer = await page.screenshot({
                captureBeyondViewport: true,
                clip: {x: 0, y, width: dimensions.width, height: chunkHeight},
              });
              const chunkPng = PNG.sync.read(Buffer.from(chunkBuffer));
              PNG.bitblt(chunkPng, outPng, 0, 0, dimensions.width, chunkHeight, 0, y);
            }
            return PNG.sync.write(outPng, {filterType: 0});
          },
        });
      }
    },
    testTimeout: 30000,
    getMatchOptions: () => ({
      // TODO: Why does CI have slightly different sizes?
      allowSizeMismatch: true,
      // TODO: upgrading from chrome 77->98 resulted in tons of color deltas in CI.
      failureThreshold: process.env.CI ? 0.12 : 0.0015,
      // failureThreshold: process.env.CI ? 0.005 : 0.0015,
      failureThresholdType: 'percent',
      maxChildProcessBufferSizeInBytes: 50 * 1024 * 1024,
    }),
    getScreenshotOptions: () => ({
      fullPage: false,
    }),
  }),
});

// Closing the browser after a long storyshots run can exceed jest's default 5s hook timeout
// (seen on macOS CI). A hook failure fails the whole suite and isn't retried by `--onlyFailures`.
afterAll(async () => {
  if (browser) await browser.close();
}, 30000);

