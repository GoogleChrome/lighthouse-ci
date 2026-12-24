/**
 * @license Copyright 2019 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

/* eslint-env jest */

const fs = require('fs');
const path = require('path');
const ApiClient = require('@lhci/utils/src/api-client.js');
const fullPreset = require('@lhci/utils/src/presets/all.js');
const {
  createServer: createGithubServer,
} = require('./fixtures/autorun-github/mock-github-server.js');
const {runCLI, startServer, safeDeleteFile} = require('./test-utils.js');

describe('Lighthouse CI upload CLI', () => {
  const uploadDir = path.join(__dirname, 'fixtures/uploads');
  const lighthouseciDir = path.join(uploadDir, '.lighthouseci');
  const fakeLhrPath = path.join(lighthouseciDir, 'lhr-12345.json');

  const writeLhr = () => {
    const fakeLhr = {finalUrl: 'foo.com', categories: {}, audits: {}};
    fakeLhr.categories.performance = {score: 0};
    fakeLhr.audits['performance-budget'] = {score: 0};
    for (const key of Object.keys(fullPreset.assertions)) {
      fakeLhr.audits[key] = {score: 1, numericValue: 1000, details: {items: [{}]}};
    }

    fs.writeFileSync(fakeLhrPath, JSON.stringify(fakeLhr));
  };

  let server;
  let serverBaseUrl;
  let apiClient;
  let project;

  beforeAll(async () => {
    process.env.LHCI_BUILD_CONTEXT__CURRENT_HASH = 'e7f1b0fa3aebb6ef95e44c0d0b820433ffdd2e63';
    process.env.LHCI_BUILD_CONTEXT__ANCESTOR_HASH = 'e7f1b0fa3aebb6ef95e44c0d0b820433ffdd2e63';

    fs.rmSync(lighthouseciDir, {recursive: true, force: true});
    fs.mkdirSync(lighthouseciDir, {recursive: true});

    writeLhr();
    server = await startServer();
    serverBaseUrl = `http://localhost:${server.port}/`;

    apiClient = new ApiClient({rootURL: serverBaseUrl});
    project = await apiClient.createProject({name: 'Test'});
  });

  afterAll(async () => {
    process.env.LHCI_BUILD_CONTEXT__CURRENT_HASH = undefined;
    process.env.LHCI_BUILD_CONTEXT__ANCESTOR_HASH = undefined;

    if (server) {
      server.process.kill();
      await safeDeleteFile(server.sqlFile);
    }
  });

  it('should upload for a build', async () => {
    expect(await apiClient.getBuilds(project.id)).toHaveLength(0);

    const {stdout, stderr, status} = await runCLI(
      ['upload', `--serverBaseUrl=${serverBaseUrl}`, `--token=${project.token}`],
      {
        cwd: uploadDir,
      }
    );

    expect(stdout).toMatchInlineSnapshot(`
      "Saving CI project Test (<UUID>)
      Saving CI build (<UUID>)
      Saved LHR to http://localhost:XXXX/ (<UUID>)
      Done saving build results to Lighthouse CI
      View build diff at http://localhost:XXXX/app/projects/test/compare/<UUID>
      No GitHub token set, skipping GitHub status check.
      "
    `);
    expect(stderr).toMatchInlineSnapshot(`""`);
    expect(status).toEqual(0);

    expect(await apiClient.getBuilds(project.id)).toHaveLength(1);
  }, 15000);

  it('should fail a duplicate upload for a build', async () => {
    expect(await apiClient.getBuilds(project.id)).toHaveLength(1);

    const {stdout, stderr, status} = await runCLI(
      ['upload', `--serverBaseUrl=${serverBaseUrl}`, `--token=${project.token}`],
      {
        cwd: uploadDir,
      }
    );

    expect(stdout).toMatchInlineSnapshot(`""`);
    expect(stderr).toMatch(/Build already exists for hash/);
    expect(status).toEqual(1);

    expect(await apiClient.getBuilds(project.id)).toHaveLength(1);
  }, 15000);

  it('should ignore a duplicate upload for a build with flag', async () => {
    expect(await apiClient.getBuilds(project.id)).toHaveLength(1);

    const {stdout, stderr, status} = await runCLI(
      ['upload', `--serverBaseUrl=${serverBaseUrl}`, `--token=${project.token}`],
      {
        cwd: uploadDir,
        env: {LHCI_UPLOAD__IGNORE_DUPLICATE_BUILD_FAILURE: '1'},
      }
    );

    expect(stdout).toMatchInlineSnapshot(
      `"Build already exists but ignore requested via options, skipping upload..."`
    );
    expect(stderr).toMatchInlineSnapshot(`""`);
    expect(status).toEqual(0);

    expect(await apiClient.getBuilds(project.id)).toHaveLength(1);
  }, 15000);

  it('should upload for a build with very long URL', async () => {
    const lhr = JSON.parse(fs.readFileSync(fakeLhrPath, 'utf8'));
    lhr.finalUrl = `http://localhost/reall${'l'.repeat(256)}y-long-url`;
    fs.writeFileSync(fakeLhrPath, JSON.stringify(lhr));

    expect(await apiClient.getBuilds(project.id)).toHaveLength(1);

    const {stdout, stderr, status} = await runCLI(
      ['upload', `--serverBaseUrl=${serverBaseUrl}`, `--token=${project.token}`],
      {
        cwd: uploadDir,
        env: {
          LHCI_BUILD_CONTEXT__CURRENT_HASH: 'cde4a48118a9be48e914c656591301ebed6972db',
        },
      }
    );

    expect(stdout).toMatchInlineSnapshot(`
      "Saving CI project Test (<UUID>)
      Saving CI build (<UUID>)
      Saved LHR to http://localhost:XXXX/ (<UUID>)
      Done saving build results to Lighthouse CI
      View build diff at http://localhost:XXXX/app/projects/test/compare/<UUID>
      No GitHub token set, skipping GitHub status check.
      "
    `);
    expect(stderr).toMatchInlineSnapshot(
      `"WARNING: audited URL exceeds character limits, truncation possible."`
    );
    expect(status).toEqual(0);

    expect(await apiClient.getBuilds(project.id)).toHaveLength(2);
  }, 15000);

  it('should upload for a build with hash-based URLs', async () => {
    const originalLhrContent = fs.readFileSync(fakeLhrPath, 'utf8');
    const lhr1Path = fakeLhrPath.replace(/lhr-\d+/, 'lhr-101');
    const lhr2Path = fakeLhrPath.replace(/lhr-\d+/, 'lhr-102');

    try {
      const lhr1 = JSON.parse(originalLhrContent);
      lhr1.finalUrl = 'http://example.com/app/index.html';
      lhr1.requestedUrl = 'http://example.com/app/index.html#/home';
      fs.writeFileSync(lhr1Path, JSON.stringify(lhr1));

      const lhr2 = JSON.parse(originalLhrContent);
      lhr2.finalUrl = 'http://example.com/app/index.html';
      lhr2.requestedUrl =
        'http://example.com/app/index.html#/document/12345678-1234-1234-1234-123456789012';
      fs.writeFileSync(lhr2Path, JSON.stringify(lhr2));
      fs.unlinkSync(fakeLhrPath);

      const {stdout, stderr, status} = await runCLI(
        ['upload', `--serverBaseUrl=${serverBaseUrl}`, `--token=${project.token}`],
        {
          cwd: uploadDir,
          env: {
            LHCI_BUILD_CONTEXT__CURRENT_HASH: 'ada2782081bfdfdac506a61964f801ca33c5a292',
          },
        }
      );

      expect(stdout).toMatchInlineSnapshot(`
        "Saving CI project Test (<UUID>)
        Saving CI build (<UUID>)
        Saved LHR to http://localhost:XXXX/ (<UUID>)
        Saved LHR to http://localhost:XXXX/ (<UUID>)
        Done saving build results to Lighthouse CI
        View build diff at http://localhost:XXXX/app/projects/test/compare/<UUID>
        No GitHub token set, skipping GitHub status check.
        "
      `);
      expect(stderr).toMatchInlineSnapshot(`""`);
      expect(status).toEqual(0);

      const builds = await apiClient.getBuilds(project.id);
      expect(builds).toHaveLength(3);
      const urls = await apiClient.getUrls(project.id, builds[0].id);
      expect(urls.map(u => u.url).sort()).toEqual([
        'http://example.com/app/index.html#/document/UUID',
        'http://example.com/app/index.html#/home',
      ]);
    } finally {
      if (fs.existsSync(lhr1Path)) fs.unlinkSync(lhr1Path);
      if (fs.existsSync(lhr2Path)) fs.unlinkSync(lhr2Path);
      fs.writeFileSync(fakeLhrPath, originalLhrContent);
    }
  }, 15000);

  it('should set a GitHub status for URLs without assertion results', async () => {
    const originalLhrContent = fs.readFileSync(fakeLhrPath, 'utf8');
    const assertionResultsPath = path.join(lighthouseciDir, 'assertion-results.json');
    const urls = ['/', '/about', '/search?q=a', '/search?q=b'].map(p => `http://example.com${p}`);
    const lhrPaths = urls.map((_, i) => fakeLhrPath.replace(/lhr-\d+/, `lhr-20${i}`));
    const githubServer = await createGithubServer();

    try {
      urls.forEach((finalUrl, i) => {
        const lhr = {...JSON.parse(originalLhrContent), finalUrl, requestedUrl: finalUrl};
        fs.writeFileSync(lhrPaths[i], JSON.stringify(lhr));
      });
      fs.unlinkSync(fakeLhrPath);

      // By default, `lhci assert` only saves the assertions that didn't pass.
      const assertionResults = [
        {url: urls[1], auditId: 'speed-index', level: 'warn', passed: false},
        {url: urls[2], auditId: 'speed-index', level: 'error', passed: false},
      ];
      fs.writeFileSync(assertionResultsPath, JSON.stringify(assertionResults));

      const {stdout, stderr, status} = await runCLI(
        [
          'upload',
          `--serverBaseUrl=${serverBaseUrl}`,
          `--token=${project.token}`,
          `--githubToken=githubToken`,
          `--githubApiHost=http://localhost:${githubServer.port}`,
        ],
        {
          cwd: uploadDir,
          env: {
            LHCI_BUILD_CONTEXT__CURRENT_HASH: 'b0c42f47e6abef0801e90e7ef54e2b22c4c1443f',
            LHCI_BUILD_CONTEXT__GITHUB_REPO_SLUG: 'GoogleChrome/lighthouse-ci',
          },
        }
      );

      // Both searches share a status, which has to stay a failure.
      expect(stdout.match(/GitHub accepted .*/g)).toEqual([
        'GitHub accepted "success" status for "lhci/url/about".',
        'GitHub accepted "failure" status for "lhci/url/search".',
        'GitHub accepted "success" status for "lhci/url/".',
      ]);
      expect(stderr).toMatchInlineSnapshot(`""`);
      expect(status).toEqual(0);
    } finally {
      await githubServer.close();
      fs.rmSync(assertionResultsPath, {force: true});
      for (const lhrPath of lhrPaths) fs.rmSync(lhrPath, {force: true});
      fs.writeFileSync(fakeLhrPath, originalLhrContent);
    }
  }, 15000);

  it('should support target=filesystem', async () => {
    const lhr = JSON.parse(fs.readFileSync(fakeLhrPath, 'utf8'));
    lhr.requestedUrl = `https://www.example.com/page`;
    lhr.fetchTime = '2020-05-22T22:12:01.000Z';
    lhr.audits['first-contentful-paint'].numericValue = 900;
    fs.writeFileSync(fakeLhrPath.replace(/lhr-\d+/, 'lhr-1'), JSON.stringify(lhr));
    lhr.fetchTime = '2020-05-22T22:12:02.000Z';
    lhr.audits['first-contentful-paint'].numericValue = 1100;
    fs.writeFileSync(fakeLhrPath.replace(/lhr-\d+/, 'lhr-2'), JSON.stringify(lhr));
    // This is the median run now
    lhr.fetchTime = '2020-05-22T22:12:03.000Z';
    lhr.categories.performance = {score: 0.5};
    lhr.audits['first-contentful-paint'].numericValue = 1000;
    fs.writeFileSync(fakeLhrPath.replace(/lhr-\d+/, 'lhr-3'), JSON.stringify(lhr));
    fs.unlinkSync(fakeLhrPath);

    const {stdout, stderr, status} = await runCLI(
      ['upload', `--target=filesystem`, `--outputDir=.lighthouseci/targetfs`],
      {cwd: uploadDir}
    );

    expect(stdout.replace(/at .*\.\.\./, 'at FOLDER...')).toMatchInlineSnapshot(`
      "Dumping 3 reports to disk at FOLDER...
      Done writing reports to disk.
      "
    `);
    expect(stderr).toMatchInlineSnapshot(`""`);
    expect(status).toEqual(0);

    const outputDir = path.join(uploadDir, '.lighthouseci/targetfs');
    const files = fs.readdirSync(outputDir).sort();
    expect(files).toEqual([
      'manifest.json',
      'www_example_com-page-2020_05_22_22_12_01.report.html',
      'www_example_com-page-2020_05_22_22_12_01.report.json',
      'www_example_com-page-2020_05_22_22_12_02.report.html',
      'www_example_com-page-2020_05_22_22_12_02.report.json',
      'www_example_com-page-2020_05_22_22_12_03.report.html',
      'www_example_com-page-2020_05_22_22_12_03.report.json',
    ]);

    const manifest = JSON.parse(fs.readFileSync(path.join(outputDir, 'manifest.json'), 'utf8'));
    expect(manifest).toEqual([
      {
        url: 'https://www.example.com/page',
        isRepresentativeRun: false,
        htmlPath: path.join(outputDir, 'www_example_com-page-2020_05_22_22_12_01.report.html'),
        jsonPath: path.join(outputDir, 'www_example_com-page-2020_05_22_22_12_01.report.json'),
        summary: {performance: 0},
      },
      {
        url: 'https://www.example.com/page',
        isRepresentativeRun: false,
        htmlPath: path.join(outputDir, 'www_example_com-page-2020_05_22_22_12_02.report.html'),
        jsonPath: path.join(outputDir, 'www_example_com-page-2020_05_22_22_12_02.report.json'),
        summary: {performance: 0},
      },
      {
        url: 'https://www.example.com/page',
        isRepresentativeRun: true,
        htmlPath: path.join(outputDir, 'www_example_com-page-2020_05_22_22_12_03.report.html'),
        jsonPath: path.join(outputDir, 'www_example_com-page-2020_05_22_22_12_03.report.json'),
        summary: {performance: 0.5},
      },
    ]);
  }, 15000);

  it('should support target=filesystem with multiple locales', async () => {
    const lhr3Path = fakeLhrPath.replace(/lhr-\d+/, 'lhr-3');
    const lhr = JSON.parse(fs.readFileSync(lhr3Path, 'utf8'));
    lhr.categories.performance.title = 'Performance';
    lhr.i18n = {
      icuMessagePaths: {
        'core/config/default-config.js | performanceCategoryTitle': [
          'categories.performance.title',
        ],
      },
    };
    fs.writeFileSync(lhr3Path, JSON.stringify(lhr));

    const {stdout, stderr, status} = await runCLI(
      [
        'upload',
        `--target=filesystem`,
        `--outputDir=.lighthouseci/targetfs-locales`,
        `--locales=en-US`,
        `--locales=fr`,
      ],
      {cwd: uploadDir}
    );

    expect(stdout.replace(/at .*\.\.\./, 'at FOLDER...')).toMatchInlineSnapshot(`
      "Dumping 6 reports to disk at FOLDER...
      Done writing reports to disk.
      "
    `);
    expect(stderr).toMatchInlineSnapshot(`""`);
    expect(status).toEqual(0);

    const outputDir = path.join(uploadDir, '.lighthouseci/targetfs-locales');
    const files = fs.readdirSync(outputDir).sort();
    expect(files).toEqual([
      'manifest.json',
      'www_example_com-page-2020_05_22_22_12_01-en_US.report.html',
      'www_example_com-page-2020_05_22_22_12_01-en_US.report.json',
      'www_example_com-page-2020_05_22_22_12_01-fr.report.html',
      'www_example_com-page-2020_05_22_22_12_01-fr.report.json',
      'www_example_com-page-2020_05_22_22_12_02-en_US.report.html',
      'www_example_com-page-2020_05_22_22_12_02-en_US.report.json',
      'www_example_com-page-2020_05_22_22_12_02-fr.report.html',
      'www_example_com-page-2020_05_22_22_12_02-fr.report.json',
      'www_example_com-page-2020_05_22_22_12_03-en_US.report.html',
      'www_example_com-page-2020_05_22_22_12_03-en_US.report.json',
      'www_example_com-page-2020_05_22_22_12_03-fr.report.html',
      'www_example_com-page-2020_05_22_22_12_03-fr.report.json',
    ]);

    const frLhr = JSON.parse(
      fs.readFileSync(
        path.join(outputDir, 'www_example_com-page-2020_05_22_22_12_03-fr.report.json'),
        'utf8'
      )
    );
    expect(frLhr.configSettings.locale).toEqual('fr');
    expect(frLhr.categories.performance.title).toEqual('Performances');

    const manifest = JSON.parse(fs.readFileSync(path.join(outputDir, 'manifest.json'), 'utf8'));
    expect(manifest).toHaveLength(6);
    expect(manifest.filter(entry => entry.isRepresentativeRun)).toHaveLength(2);
  }, 15000);
});
