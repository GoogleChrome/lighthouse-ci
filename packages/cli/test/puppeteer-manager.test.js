/**
 * @license Copyright 2026 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

/* eslint-env jest */

const fs = require('fs');
const os = require('os');
const path = require('path');
const PuppeteerManager = require('../src/collect/puppeteer-manager.js');

describe('PuppeteerManager', () => {
  it.each(['puppeteer', 'puppeteer-core'])(
    'prefers the %s installation in the current project',
    packageName => {
      const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-puppeteer-'));
      const puppeteerDir = path.join(projectDir, 'node_modules', packageName);
      fs.mkdirSync(puppeteerDir, {recursive: true});
      fs.writeFileSync(
        path.join(puppeteerDir, 'index.js'),
        `module.exports = {source: '${packageName}'};`
      );
      const cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue(projectDir);

      try {
        expect(PuppeteerManager._requirePuppeteer().source).toBe(packageName);
      } finally {
        cwdSpy.mockRestore();
        fs.rmSync(projectDir, {recursive: true, force: true});
      }
    }
  );

  it('prefers puppeteer over puppeteer-core in the current project', () => {
    const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-puppeteer-'));
    for (const packageName of ['puppeteer', 'puppeteer-core']) {
      const puppeteerDir = path.join(projectDir, 'node_modules', packageName);
      fs.mkdirSync(puppeteerDir, {recursive: true});
      fs.writeFileSync(
        path.join(puppeteerDir, 'index.js'),
        `module.exports = {source: '${packageName}'};`
      );
    }
    const cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue(projectDir);

    try {
      expect(PuppeteerManager._requirePuppeteer().source).toBe('puppeteer');
    } finally {
      cwdSpy.mockRestore();
      fs.rmSync(projectDir, {recursive: true, force: true});
    }
  });

  it('falls back to the CLI dependency tree', () => {
    const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-puppeteer-'));
    const cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue(projectDir);

    try {
      expect(PuppeteerManager._requirePuppeteer().launch).toEqual(expect.any(Function));
    } finally {
      cwdSpy.mockRestore();
      fs.rmSync(projectDir, {recursive: true, force: true});
    }
  });

  it('closes the launched browser when close() is called', async () => {
    const close = jest.fn().mockResolvedValue(undefined);
    const mockBrowser = {
      wsEndpoint: () => 'ws://127.0.0.1:9222/devtools/browser/123',
      close,
    };
    const launch = jest.fn().mockResolvedValue(mockBrowser);
    const requireSpy = jest
      .spyOn(PuppeteerManager, '_requirePuppeteer')
      .mockReturnValue(/** @type {any} */ ({launch}));

    try {
      const manager = new PuppeteerManager({puppeteerScript: './script.js'});
      await manager.close();
      expect(close).not.toHaveBeenCalled();

      await expect(manager.getBrowserPort()).resolves.toBe(9222);
      expect(launch).toHaveBeenCalledTimes(1);

      await manager.close();
      expect(close).toHaveBeenCalledTimes(1);

      await manager.close();
      expect(close).toHaveBeenCalledTimes(1);
    } finally {
      requireSpy.mockRestore();
    }
  });

  it.each([
    {type: 'relative', getScriptPath: () => './script.js'},
    {type: 'absolute', getScriptPath: dir => path.join(dir, 'script.js')},
  ])('runs a puppeteerScript with a $type path', async ({getScriptPath}) => {
    const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-puppeteer-'));
    fs.writeFileSync(
      path.join(projectDir, 'script.js'),
      'module.exports = (browser, {url}) => browser.visit(url);'
    );
    const visit = jest.fn();
    const cwdSpy = jest.spyOn(process, 'cwd').mockReturnValue(projectDir);
    const requireSpy = jest
      .spyOn(PuppeteerManager, '_requirePuppeteer')
      .mockReturnValue(/** @type {any} */ ({launch: async () => ({visit})}));

    try {
      const manager = new PuppeteerManager({puppeteerScript: getScriptPath(projectDir)});
      await manager.invokePuppeteerScriptForUrl('http://example.com');
      expect(visit).toHaveBeenCalledWith('http://example.com');
    } finally {
      cwdSpy.mockRestore();
      requireSpy.mockRestore();
      fs.rmSync(projectDir, {recursive: true, force: true});
    }
  });

  it('returns undefined from getChromiumPath when using puppeteer-core', async () => {
    const requireSpy = jest
      .spyOn(PuppeteerManager, '_requirePuppeteer')
      .mockReturnValue(require('puppeteer-core'));

    try {
      await expect(
        PuppeteerManager.getChromiumPath({puppeteerScript: 'script.js'})
      ).resolves.toBeUndefined();
    } finally {
      requireSpy.mockRestore();
    }
  });
});
