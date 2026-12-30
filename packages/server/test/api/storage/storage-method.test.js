/**
 * @license Copyright 2019 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

/* eslint-env jest */

const PRandom = require('@lhci/utils/src/seed-data/prandom.js');
const StorageMethod = require('../../../src/api/storage/storage-method.js');
const SqlStorageMethod = require('../../../src/api/storage/sql/sql.js');
const {definitions, getDefinitions} = require('../../../src/api/statistic-definitions.js');
const mysqlUtf8mb4Migration = require('../../../src/api/storage/sql/migrations/20261111-mysql-utf8mb4.js');

describe('StorageMethod', () => {
  let prandom;

  beforeEach(() => {
    prandom = new PRandom();
  });

  describe('mysql utf8mb4 migration', () => {
    it('should convert tables to utf8mb4 in migration for mysql', async () => {
      const query = jest.fn().mockResolvedValue(undefined);
      const queryInterface = /** @type {any} */ ({
        quoteIdentifier: /** @param {string} id */ id => `\`${id}\``,
        sequelize: {query},
      });

      await mysqlUtf8mb4Migration.up({
        queryInterface,
        options: {
          storageMethod: 'sql',
          sqlDialect: 'mysql',
        },
      });

      expect(query.mock.calls.map(c => c[0])).toEqual([
        'ALTER TABLE `projects` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
        'ALTER TABLE `builds` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
        'ALTER TABLE `runs` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
        'ALTER TABLE `statistics` CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;',
      ]);

      query.mockClear();
      await mysqlUtf8mb4Migration.down({
        queryInterface,
        options: {
          storageMethod: 'sql',
          sqlDialect: 'mysql',
        },
      });

      expect(query.mock.calls.map(c => c[0])).toEqual([
        'ALTER TABLE `projects` CONVERT TO CHARACTER SET utf8 COLLATE utf8_general_ci;',
        'ALTER TABLE `builds` CONVERT TO CHARACTER SET utf8 COLLATE utf8_general_ci;',
        'ALTER TABLE `runs` CONVERT TO CHARACTER SET utf8 COLLATE utf8_general_ci;',
        'ALTER TABLE `statistics` CONVERT TO CHARACTER SET utf8 COLLATE utf8_general_ci;',
      ]);
    });

    it('should be a no-op in utf8mb4 migration for non-mysql dialects', async () => {
      const query = jest.fn();
      const queryInterface = /** @type {any} */ ({
        quoteIdentifier: /** @param {string} id */ id => `"${id}"`,
        sequelize: {query},
      });

      await mysqlUtf8mb4Migration.up({
        queryInterface,
        options: {
          storageMethod: 'sql',
          sqlDialect: 'postgres',
        },
      });
      await mysqlUtf8mb4Migration.down({
        queryInterface,
        options: {
          storageMethod: 'sql',
          sqlDialect: 'sqlite',
        },
      });

      expect(query).not.toHaveBeenCalled();
    });
  });

  describe('user timing statistics', () => {
    const mark = 'user-timing:mark:cart.ready';
    const measure = 'user-timing:measure:cart.ready';
    const timings = ['mark:cart.ready', 'measure:cart.ready'];
    const report = items => ({
      categories: {},
      audits: {'user-timings': {details: {type: 'table', items}}},
    });
    const duration = value => ({
      name: 'cart.ready',
      timingType: 'Measure',
      startTime: 100,
      duration: value,
    });

    it('uses the original definitions unless configured and bounds the allowlist', () => {
      expect(getDefinitions()).toBe(definitions);
      expect(getDefinitions([])).toBe(definitions);
      expect(Object.keys(getDefinitions([...timings, ...timings]))).toEqual([
        ...Object.keys(definitions),
        mark,
        measure,
      ]);
      expect(() => getDefinitions(['paint:cart.ready'])).toThrow();
      expect(() => getDefinitions(['mark:'])).toThrow();
      expect(() => getDefinitions(['measure:' + 'a'.repeat(81)])).toThrow();
      expect(() => getDefinitions(Array.from({length: 21}, (_, i) => 'mark:' + i))).toThrow();
    });

    it('takes one median per reporting run and ignores malformed rows and missing audits', () => {
      const stats = getDefinitions(timings);
      const missing = [
        {},
        {audits: {}},
        {audits: {'user-timings': {}}},
        report(null),
        report({}),
        report([null, {}, duration('0'), duration(NaN), duration(Infinity), duration(-1)]),
        report([
          {...duration(5), name: 'Cart.ready'},
          {...duration(6), name: 'cart-ready'},
        ]),
      ];
      expect(stats[measure](missing)).toEqual({value: -1});
      expect(stats[measure]([...missing, report([duration(0)])])).toEqual({value: 0});
      const runs = [
        report([4, 7, 8, 9, 10].map(duration)),
        report([duration(1)]),
        report([duration(2)]),
      ];
      expect(stats[measure]([...runs, ...missing])).toEqual({value: 2});
      expect(stats[measure]([runs[0]])).toEqual({value: 8});
    });

    it('refreshes renamed timings and ignores cached timings when disabled', async () => {
      const build = {id: 'build', projectId: 'cart', lifecycle: 'sealed'};
      const url = 'https://example.com/';
      const rows = [];
      const storage = {
        statisticDefinitions: getDefinitions(['mark:cart.ready']),
        findBuildById: async () => build,
        getUrls: async () => [{url}],
        getRuns: jest.fn().mockResolvedValue([{url, lhr: JSON.stringify(report([duration(42)]))}]),
        _createOrUpdateStatistic: async row => {
          rows.push(row);
          return row;
        },
        _getStatistics: async () => rows,
      };
      const read = () => StorageMethod.getOrCreateStatistics(storage, build.projectId, build.id);
      expect(await read()).toContainEqual(expect.objectContaining({name: mark, value: -1}));
      storage.statisticDefinitions = getDefinitions(['measure:cart.ready']);
      const renamed = await read();
      expect(renamed).toContainEqual(expect.objectContaining({name: measure, value: 42}));
      expect(renamed.some(s => s.name === mark)).toBe(false);
      storage.statisticDefinitions = getDefinitions();
      expect((await read()).map(s => s.name).sort()).toEqual(Object.keys(definitions).sort());
      expect(storage.getRuns).toHaveBeenCalledTimes(2);
    });

    it('recomputes missing statistics when duplicate rows match expectedCount', async () => {
      const build = {id: 'build', projectId: 'cart', lifecycle: 'sealed'};
      const url = 'https://example.com/';
      const rows = [];
      const storage = {
        statisticDefinitions: getDefinitions(['mark:cart.ready']),
        findBuildById: async () => build,
        getUrls: async () => [{url}],
        getRuns: jest.fn().mockResolvedValue([{url, lhr: JSON.stringify(report([duration(42)]))}]),
        _createOrUpdateStatistic: async row => {
          rows.push(row);
          return row;
        },
        _getStatistics: async () => rows,
      };
      const read = () => StorageMethod.getOrCreateStatistics(storage, build.projectId, build.id);
      await read();
      // Duplicate an existing active row so length === expectedCount while measure is missing.
      const existingMark = rows.find(s => s.name === mark);
      rows.push({...existingMark});
      storage.statisticDefinitions = getDefinitions(timings);
      const backfilled = await read();
      expect(backfilled).toHaveLength(Object.keys(definitions).length + 2);
      expect(backfilled).toContainEqual(expect.objectContaining({name: mark, value: -1}));
      expect(backfilled).toContainEqual(expect.objectContaining({name: measure, value: 42}));
      expect(storage.getRuns).toHaveBeenCalledTimes(2);
    });

    it('backfills missing built-in statistics on exact count collision with stale user timings', async () => {
      const storage = new SqlStorageMethod();
      await storage.initialize({
        storageMethod: 'sql',
        sqlDialect: 'sqlite',
        sqlDatabasePath: ':memory:',
        userTimings: ['mark:a', 'mark:b', 'mark:c'],
      });
      try {
        const project = await storage.createProject({name: 'UpgradeRepro', baseBranch: 'main'});
        const build = await storage.createBuild({
          projectId: project.id,
          hash: 'rev1',
          branch: 'main',
          lifecycle: 'unsealed',
          runAt: new Date().toISOString(),
        });
        await storage.createRun({
          projectId: project.id,
          buildId: build.id,
          url: 'https://example.com/',
          lhr: JSON.stringify({
            lighthouseVersion: '13.9.0',
            categories: {'agentic-browsing': {score: 0.75}},
            audits: {
              'user-timings': {
                details: {
                  type: 'table',
                  items: [
                    {name: 'a', timingType: 'Mark', startTime: 11},
                    {name: 'b', timingType: 'Mark', startTime: 22},
                    {name: 'c', timingType: 'Mark', startTime: 33},
                  ],
                },
              },
            },
          }),
        });
        await storage.sealBuild(project.id, build.id);

        // Simulate a build sealed before 3 built-in stats were added at VERSION=2
        // (65 built-ins + 3 stale user-timing rows === 68 built-in definitions).
        const missingBuiltins = [
          'category_agentic-browsing_median',
          'category_agentic-browsing_min',
          'category_agentic-browsing_max',
        ];
        const {statisticModel} = storage._sql();
        await statisticModel.destroy({where: {buildId: build.id, name: missingBuiltins}});
        const storedBefore = await storage._getStatistics(project.id, build.id);
        expect(storedBefore).toHaveLength(Object.keys(definitions).length);
        expect(storedBefore.every(r => r.version === 2)).toBe(true);

        // Read with userTimings disabled (default built-in definitions only).
        storage.statisticDefinitions = definitions;
        const rows = await storage.getStatistics(project.id, build.id);
        expect(rows).toHaveLength(Object.keys(definitions).length);
        expect(rows.filter(r => r.name.startsWith('user-timing:'))).toEqual([]);
        for (const name of missingBuiltins) {
          expect(rows).toContainEqual(expect.objectContaining({name, value: 0.75}));
        }

        // Subsequent read hits the cache without recomputing from runs.
        const getRunsSpy = jest.spyOn(storage, 'getRuns');
        const cached = await storage.getStatistics(project.id, build.id);
        expect(cached).toHaveLength(Object.keys(definitions).length);
        expect(cached.filter(r => r.name.startsWith('user-timing:'))).toEqual([]);
        expect(getRunsSpy).not.toHaveBeenCalled();
      } finally {
        await storage.close();
      }
    }, 30000);

    it('stores separate mark and measure histories across sealed builds', async () => {
      const storage = new SqlStorageMethod();
      await storage.initialize({
        storageMethod: 'sql',
        sqlDialect: 'sqlite',
        sqlDatabasePath: ':memory:',
        userTimings: timings,
      });
      try {
        const {id: projectId} = await storage.createProject({name: 'Cart', baseBranch: 'main'});
        const history = [];
        for (const [hash, value] of [
          ['a', 40],
          ['b', 240],
          ['c', null],
          ['d', 0],
        ]) {
          const {id: buildId} = await storage.createBuild({
            projectId,
            hash,
            branch: 'main',
            lifecycle: 'unsealed',
            runAt: new Date().toISOString(),
          });
          const items = [{name: 'cart.ready', timingType: 'Mark', startTime: 12}];
          if (value !== null) items.push(duration(value));
          await storage.createRun({
            projectId,
            buildId,
            url: 'https://example.com/',
            lhr: JSON.stringify(report(items)),
          });
          await storage.sealBuild(projectId, buildId);
          const rows = await storage.getStatistics(projectId, buildId);
          expect(rows).toHaveLength(Object.keys(definitions).length + 2);
          expect(rows.find(s => s.name === mark).value).toBe(12);
          history.push(rows.find(s => s.name === measure).value);
        }
        expect(history).toEqual([40, 240, -1, 0]);
      } finally {
        await storage.close();
      }
    }, 30000);
  });

  describe('#generateSlug()', () => {
    it('should use the base slug', () => {
      expect(StorageMethod.generateSlug('My Project')).toEqual('my-project');
      expect(StorageMethod.generateSlug('  10 Things @#$@FSD!')).toEqual('10-things-fsd-');
    });

    it('should cutoff at maxLength', () => {
      expect(StorageMethod.generateSlug('123456789', {maxLength: 5})).toEqual('12345');
    });

    it('should add randomness', () => {
      expect(StorageMethod.generateSlug('12345', {randomLength: 2, prandom})).toEqual('12345-zc');
      expect(StorageMethod.generateSlug('12345', {randomLength: 1, prandom})).toEqual('12345-k');
    });

    it('should truncate to add randomness', () => {
      expect(StorageMethod.generateSlug('12345', {maxLength: 4, randomLength: 2, prandom})).toEqual(
        '1-zc'
      );
    });

    it('should throw if random length is too high', () => {
      expect(() =>
        StorageMethod.generateSlug('1', {maxLength: 4, randomLength: 3, prandom})
      ).toThrow();
    });
  });
});
