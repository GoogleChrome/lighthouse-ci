/**
 * @license Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

/* eslint-env jest */

const fs = require('fs');
const os = require('os');
const path = require('path');
const FallbackServer = require('../src/collect/fallback-server.js');
const {startFallbackServer} = require('./test-utils.js');

describe('fallbackServer', () => {
  let server;
  const fixturesDir = path.join(__dirname, 'fixtures', 'collect-static-dir-without-urls');

  const fetchBody = async url => (await fetch(`http://localhost:${server.port}${url}`)).text();

  describe('without isSinglePageApplication', () => {
    beforeAll(async () => {
      server = await startFallbackServer(fixturesDir, {isSinglePageApplication: false});
    });

    afterAll(async () => {
      await server.close();
    });

    it('should fetch /', async () => {
      const body = await fetchBody('/');
      expect(body).toContain('index test page');
    });

    it('should fetch /checkout.html', async () => {
      const body = await fetchBody('/checkout.html');
      expect(body).toContain('checkout test page');
    });

    it('should fetch a 404 route', async () => {
      const body = await fetchBody('/missing');
      expect(body).toContain('Cannot GET /missing');
    });

    it('should bind to loopback address only', () => {
      expect(server._server.address()).toMatchObject({address: '127.0.0.1'});
    });
  });

  describe('with isSinglePageApplication', () => {
    beforeAll(async () => {
      server = await startFallbackServer(fixturesDir, {isSinglePageApplication: true});
    });

    afterAll(async () => {
      await server.close();
    });

    it('should fetch /', async () => {
      const body = await fetchBody('/');
      expect(body).toContain('index test page');
    });

    it('should fetch /checkout.html', async () => {
      const body = await fetchBody('/checkout.html');
      expect(body).toContain('checkout test page');
    });

    it('should serve index for a 404', async () => {
      const body = await fetchBody('/missing');
      expect(body).toContain('index test page');
    });
  });

  describe('#readHtmlFilesInDirectory()', () => {
    let tmpDir = '';

    beforeAll(() => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-fallback'));
      fs.writeFileSync(`${tmpDir}/index.html`, '');
      fs.writeFileSync(`${tmpDir}/404.html`, '');
      fs.mkdirSync(`${tmpDir}/checkout`);
      fs.writeFileSync(`${tmpDir}/checkout/index.html`, '');
      fs.mkdirSync(`${tmpDir}/pricing`);
      fs.writeFileSync(`${tmpDir}/pricing/index.html`, '');
      fs.mkdirSync(`${tmpDir}/pricing/plans`);
      fs.writeFileSync(`${tmpDir}/pricing/plans/index.html`, '');
      // These should be ignored
      fs.mkdirSync(`${tmpDir}/node_modules`);
      fs.writeFileSync(`${tmpDir}/node_modules/index.html`, '');
      fs.mkdirSync(`${tmpDir}/.lighthouseci`);
      fs.writeFileSync(`${tmpDir}/.lighthouseci/index.html`, '');
    });

    it('should find all HTML files', () => {
      expect(FallbackServer.readHtmlFilesInDirectory(tmpDir, 2)).toEqual([
        {file: '404.html', depth: 0},
        {file: 'index.html', depth: 0},
        {file: 'checkout/index.html', depth: 1},
        {file: 'pricing/index.html', depth: 1},
        {file: 'pricing/plans/index.html', depth: 2},
      ]);
    });

    it('should only traverse depth', () => {
      expect(FallbackServer.readHtmlFilesInDirectory(tmpDir, 1)).toEqual([
        {file: '404.html', depth: 0},
        {file: 'index.html', depth: 0},
        {file: 'checkout/index.html', depth: 1},
        {file: 'pricing/index.html', depth: 1},
      ]);
    });
  });
});

describe('HTML extension fallback', () => {
  const fixturesDir = path.join(__dirname, 'fixtures', 'collect-static-dir-without-urls');
  let server;

  beforeAll(async () => {
    server = new FallbackServer(fixturesDir, false, true);
    await server.listen();
  });
  afterAll(async () => {
    await server.close();
  });

  it('serves the matching HTML file for extensionless paths', async () => {
    for (const url of ['/checkout', '/app/checkout?view=1']) {
      const response = await fetch(`http://127.0.0.1:${server.port}${url}`);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toMatch(/^text\/html/);
      expect(await response.text()).toContain('checkout test page');
    }
  });
});

describe('HTML extension fallback precedence', () => {
  let tmpDir;
  let server;

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-extensions-'));
    fs.writeFileSync(path.join(tmpDir, 'exact'), 'exact file');
    fs.writeFileSync(path.join(tmpDir, 'exact.html'), 'HTML fallback');
    fs.mkdirSync(path.join(tmpDir, 'app'));
    fs.writeFileSync(path.join(tmpDir, 'app', 'exact.html'), 'root mount fallback');
    fs.writeFileSync(path.join(tmpDir, 'app', 'pricing.html'), 'root pricing fallback');
    fs.mkdirSync(path.join(tmpDir, 'pricing'));
    fs.writeFileSync(path.join(tmpDir, 'blog.html'), 'blog sibling');
    fs.writeFileSync(path.join(tmpDir, 'index.html'), 'home');
    fs.mkdirSync(path.join(tmpDir, 'blog'));
    fs.writeFileSync(path.join(tmpDir, 'space name.html'), 'encoded page');
    fs.writeFileSync(path.join(tmpDir, 'dotted.path.html'), 'dotted page');
    fs.writeFileSync(path.join(tmpDir, 'folder.html'), 'HTML sibling');
    fs.mkdirSync(path.join(tmpDir, 'folder'));
    fs.writeFileSync(path.join(tmpDir, 'folder', 'index.html'), 'directory index');
    server = new FallbackServer(tmpDir, false, true);
    await server.listen();
  });
  afterAll(async () => {
    await server.close();
    fs.rmSync(tmpDir, {recursive: true, force: true});
  });

  it('checks exact files and root HTML before the /app alias', async () => {
    for (const [url, body] of [
      ['/exact', 'exact file'],
      ['/app/exact', 'root mount fallback'],
    ]) {
      const response = await fetch(`http://127.0.0.1:${server.port}${url}`);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(body);
    }
  });

  it('keeps alias exact-file behavior when the option is off', async () => {
    const defaultServer = new FallbackServer(tmpDir, false, false);
    await defaultServer.listen();
    try {
      const response = await fetch(`http://127.0.0.1:${defaultServer.port}/app/exact`);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe('exact file');
    } finally {
      await defaultServer.close();
    }
  });

  it('checks the root HTML fallback before the /app alias', async () => {
    const response = await fetch(`http://127.0.0.1:${server.port}/app/pricing`, {
      redirect: 'manual',
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('root pricing fallback');
  });

  it('redirects an existing directory even if it has no index', async () => {
    const response = await fetch(`http://127.0.0.1:${server.port}/blog`, {redirect: 'manual'});
    expect(response.status).toBe(301);
    expect(
      new URL(response.headers.get('location'), `http://127.0.0.1:${server.port}`).pathname
    ).toBe('/blog/');
    expect((await fetch(`http://127.0.0.1:${server.port}/blog/`)).status).toBe(404);
  });

  it('falls back to the SPA index after an index-less directory redirect', async () => {
    const spaServer = new FallbackServer(tmpDir, true, true);
    await spaServer.listen();
    try {
      const url = `http://127.0.0.1:${spaServer.port}/blog`;
      const redirect = await fetch(url, {redirect: 'manual'});
      expect(redirect.status).toBe(301);
      const result = await fetch(`${url}/`);
      expect(result.status).toBe(200);
      expect(await result.text()).toBe('home');
    } finally {
      await spaServer.close();
    }
  });

  it('resolves an encoded extensionless path', async () => {
    const response = await fetch(`http://127.0.0.1:${server.port}/space%20name`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('encoded page');
  });

  it('preserves directory redirects and index files', async () => {
    for (const url of ['/folder', '/app/folder']) {
      const response = await fetch(`http://127.0.0.1:${server.port}${url}`, {redirect: 'manual'});
      expect(response.status).toBe(301);
      expect(
        new URL(response.headers.get('location'), `http://127.0.0.1:${server.port}`).pathname
      ).toBe(`${url}/`);
      const index = await fetch(`http://127.0.0.1:${server.port}${url}/`);
      expect(await index.text()).toBe('directory index');
    }
  });

  it('does not try HTML for a path with an extension', async () => {
    const response = await fetch(`http://127.0.0.1:${server.port}/dotted.path`);
    expect(response.status).toBe(404);
  });

  it('uses static fallback only for GET and HEAD without a trailing slash', async () => {
    const url = `http://127.0.0.1:${server.port}/space%20name`;
    const head = await fetch(url, {method: 'HEAD'});
    expect(head.status).toBe(200);
    expect(head.headers.get('content-type')).toMatch(/text\/html/);
    expect(await head.text()).toBe('');
    expect((await fetch(url, {method: 'POST'})).status).toBe(404);
    expect((await fetch(`${url}/`)).status).toBe(404);
  });

  it('returns 404 for a missing path', async () => {
    const response = await fetch(`http://127.0.0.1:${server.port}/missing`);
    expect(response.status).toBe(404);
  });
});

it('serves app.html before the /app alias when no app directory exists', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhci-app-html-'));
  fs.writeFileSync(path.join(tmpDir, 'index.html'), 'home');
  fs.writeFileSync(path.join(tmpDir, 'app.html'), 'app page');
  const server = new FallbackServer(tmpDir, false, true);
  await server.listen();
  try {
    const response = await fetch(`http://127.0.0.1:${server.port}/app`, {redirect: 'manual'});
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('app page');
  } finally {
    await server.close();
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
});

it('serves a matching HTML file before the SPA fallback', async () => {
  const fixturesDir = path.join(__dirname, 'fixtures', 'collect-static-dir-without-urls');
  const server = new FallbackServer(fixturesDir, true, true);
  await server.listen();
  try {
    const matched = await fetch(`http://127.0.0.1:${server.port}/checkout`);
    expect(matched.status).toBe(200);
    expect(await matched.text()).toContain('checkout test page');
    const missing = await fetch(`http://127.0.0.1:${server.port}/missing`);
    expect(missing.status).toBe(200);
    expect(await missing.text()).toContain('index test page');
  } finally {
    await server.close();
  }
});
