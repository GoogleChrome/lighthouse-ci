/**
 * @license Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

/* eslint-env jest */
const path = require('path');
const yargs = require('yargs');
const NodeRunner = require('../src/collect/node-runner.js');
const savedReports = require('@lhci/utils/src/saved-reports.js');
jest.spyOn(savedReports, 'saveLHR').mockResolvedValue(undefined);
const collect = require('../src/collect/collect.js');
const staticDir = path.join(__dirname, 'fixtures', 'collect-static-dir-without-urls');
describe('HTML extension fallback config', () => {
  afterAll(() => jest.restoreAllMocks());
  afterEach(() => jest.clearAllMocks());
  it.each([
    [[], {}, 404],
    [['--static-dist-dir-html-extension-fallback'], {}, 200],
    [[], {staticDistDirHtmlExtensionFallback: true}, 200],
    [
      ['--no-static-dist-dir-html-extension-fallback'],
      {staticDistDirHtmlExtensionFallback: true},
      404,
    ],
  ])(
    'applies flags %j and config %j when collecting an extensionless URL',
    async (flags, config, expectedStatus) => {
      let response;
      const runner = jest
        .spyOn(NodeRunner.prototype, 'runUntilSuccess')
        .mockImplementation(async url => {
          const target = new URL(url);
          expect(target.pathname).toBe('/checkout');
          target.hostname = '127.0.0.1';
          const result = await fetch(target);
          response = {status: result.status, body: await result.text()};
          return {};
        });
      const options = collect
        .buildCommand(yargs([]))
        .config(config)
        .parse([
          '--staticDistDir',
          staticDir,
          '--url',
          '/checkout',
          '--numberOfRuns',
          '1',
          '--additive',
          '--chromePath',
          'unused',
          ...flags,
        ]);
      await collect.runCommand(options);
      expect(runner).toHaveBeenCalledTimes(1);
      expect(response.status).toBe(expectedStatus);
      if (expectedStatus === 200) expect(response.body).toContain('checkout test page');
    }
  );
});
