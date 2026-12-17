/**
 * @license Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

/* eslint-env jest */

/** @type {any} */
const baseLhr5_ = require('../fixtures/lh-5-6-0-verge-a.json');
/** @type {any} */
const baseLhr6_ = require('../fixtures/lh-6-0-0-coursehero-a.json');
/** @type {any} */
const baseLhr62_ = require('../fixtures/lh-6-2-0-coursehero-a.json');
/** @type {any} */
const baseLhr641_ = require('../fixtures/lh-6-4-1-coursehero-a.json');
/** @type {any} */
const baseLhr700_ = require('../fixtures/lh-7-0-0-coursehero-a.json');
/** @type {any} */
const baseLhr800_ = require('../fixtures/lh-8-0-0-coursehero-a.json');
/** @type {any} */
const baselhr930_ = require('../fixtures/lh-9-3-0-coursehero-a.json');
/** @type {any} */
const baselhr1010_ = require('../fixtures/lh-10-1-0-coursehero-a.json');
/** @type {any} */
const baselhr1140_ = require('../fixtures/lh-11-4-0-coursehero-a.json');
/** @type {any} */
const baselhr1200_ = require('../fixtures/lh-12-0-0-coursehero-a.json');
/** @type {any} */
const baselhr1261_ = require('../fixtures/lh-12-6-1-coursehero-a.json');
/** @type {any} */
const baselhr1360_ = require('../fixtures/lh-13-6-0-coursehero-a.json');
/** @type {any} */
const baselhr1380_ = require('../fixtures/lh-13-8-0-coursehero-a.json');
/** @type {any} */
const baselhr1390_ = require('../fixtures/lh-13-9-0-coursehero-a.json');
const {definitions} = require('../../src/api/statistic-definitions.js');

describe('Statistic Definitions', () => {
  /** @type {LH.Result} */
  const baseLhr5 = baseLhr5_;
  /** @type {LH.Result} */
  const baseLhr6 = baseLhr6_;
  /** @type {LH.Result} */
  const baseLhr62 = baseLhr62_;
  /** @type {LH.Result} */
  const baseLhr641 = baseLhr641_;
  /** @type {LH.Result} */
  const baseLhr700 = baseLhr700_;
  /** @type {LH.Result} */
  const baseLhr800 = baseLhr800_;
  /** @type {LH.Result} */
  const baselhr930 = baselhr930_;
  /** @type {LH.Result} */
  const baselhr1010 = baselhr1010_;
  /** @type {LH.Result} */
  const baselhr1140 = baselhr1140_;
  /** @type {LH.Result} */
  const baselhr1200 = baselhr1200_;
  /** @type {LH.Result} */
  const baselhr1261 = baselhr1261_;
  /** @type {LH.Result} */
  const baselhr1360 = baselhr1360_;
  /** @type {LH.Result} */
  const baselhr1380 = baselhr1380_;
  /** @type {LH.Result} */
  const baselhr1390 = baselhr1390_;

  describe('meta_lighthouse_version()', () => {
    const run = definitions.meta_lighthouse_version;

    it('should extract the version', () => {
      expect(run([baseLhr5])).toEqual({value: 50600});
      expect(run([baseLhr6])).toEqual({value: 60000});
      expect(run([baseLhr62])).toEqual({value: 60200});
      expect(run([baseLhr641])).toEqual({value: 60401});
      expect(run([baseLhr700])).toEqual({value: 70000});
      expect(run([baseLhr800])).toEqual({value: 80000});
      expect(run([baselhr930])).toEqual({value: 90300});
      expect(run([baselhr1010])).toEqual({value: 100100});
      expect(run([baselhr1140])).toEqual({value: 110400});
      expect(run([baselhr1200])).toEqual({value: 120000});
      expect(run([baselhr1261])).toEqual({value: 120601});
      expect(run([baselhr1360])).toEqual({value: 130600});
      expect(run([baselhr1380])).toEqual({value: 130800});
      expect(run([baselhr1390])).toEqual({value: 130900});
      expect(run([{...baseLhr5, lighthouseVersion: '1.2.3-beta.0'}])).toEqual({value: 10203});
    });

    it('should fallback to 0 for bad versions', () => {
      expect(run([{...baseLhr5, lighthouseVersion: 'empty'}])).toEqual({value: 0});
      expect(run([{...baseLhr5, lighthouseVersion: '5.6'}])).toEqual({value: 0});
    });
  });

  describe('audit_interactive_median()', () => {
    const run = definitions.audit_interactive_median;

    it('should extract the median value', () => {
      const low = JSON.parse(JSON.stringify(baseLhr5));
      const high = JSON.parse(JSON.stringify(baseLhr5));
      low.audits.interactive.numericValue = 1e3;
      high.audits.interactive.numericValue = 100e3;
      expect(run([low, high, baseLhr5]).value).toBeCloseTo(43223.58);
      expect(run([baseLhr6, low, high]).value).toBeCloseTo(20253.43);
      expect(run([high, baseLhr62, low]).value).toBeCloseTo(19669.83);
      expect(run([high, baseLhr641, low]).value).toBeCloseTo(19945.48);
      expect(run([high, baseLhr700, low]).value).toBeCloseTo(21206.92);
      expect(run([high, baseLhr800, low]).value).toBeCloseTo(20822.103);
      expect(run([high, baselhr930, low]).value).toBeCloseTo(20525.578);
      expect(run([high, baselhr1010, low]).value).toBeCloseTo(21627.392);
      expect(run([high, baselhr1140, low]).value).toBeCloseTo(80796.283);
      expect(run([high, baselhr1200, low]).value).toBeCloseTo(82970.673);
      expect(run([high, baselhr1261, low]).value).toBeCloseTo(84118.687);
      expect(run([high, baselhr1360, low]).value).toBeCloseTo(10702.407);
      expect(run([high, baselhr1380, low]).value).toBeCloseTo(14543.353);
      expect(run([high, baselhr1390, low]).value).toBeCloseTo(14220.448);
    });
  });

  describe('audit_cumulative-layout-shift_median()', () => {
    const run = definitions['audit_cumulative-layout-shift_median'];

    it('should extract the median value', () => {
      const low = JSON.parse(JSON.stringify(baseLhr6));
      const high = JSON.parse(JSON.stringify(baseLhr6));
      low.audits['cumulative-layout-shift'].numericValue = 0;
      high.audits['cumulative-layout-shift'].numericValue = 100;
      expect(run([baseLhr5]).value).toBe(-1);
      expect(run([baseLhr6, low, high]).value).toBeCloseTo(0.134375, 4);
      expect(run([high, baseLhr62, low]).value).toBeCloseTo(0.15072, 4);
      expect(run([high, baseLhr641, low]).value).toBeCloseTo(0.15057, 4);
      expect(run([high, baseLhr700, low]).value).toBeCloseTo(0.151162, 4);
      expect(run([high, baseLhr800, low]).value).toBeCloseTo(0.111612, 4);
      expect(run([high, baselhr930, low]).value).toBeCloseTo(0.150538, 4);
      expect(run([high, baselhr1010, low]).value).toBeCloseTo(0.17634, 4);
      expect(run([high, baselhr1140, low]).value).toBeCloseTo(0.030344, 4);
      expect(run([high, baselhr1200, low]).value).toBeCloseTo(0.000917, 4);
      expect(run([high, baselhr1261, low]).value).toBeCloseTo(0.028675, 4);
      expect(run([high, baselhr1360, low]).value).toBeCloseTo(0.018181, 4);
      expect(run([high, baselhr1380, low]).value).toBeCloseTo(0, 4);
      expect(run([high, baselhr1390, low]).value).toBeCloseTo(0, 4);
    });
  });

  describe('category_performance_median()', () => {
    const run = definitions.category_performance_median;

    it('should extract the median value', () => {
      const low = JSON.parse(JSON.stringify(baseLhr5));
      const high = JSON.parse(JSON.stringify(baseLhr5));
      low.categories.performance.score = 0.01;
      high.categories.performance.score = 0.99;
      expect(run([low, high, baseLhr5]).value).toBeCloseTo(0.18);
      expect(run([baseLhr6, low, high]).value).toBeCloseTo(0.16);
      expect(run([high, baseLhr62, low]).value).toBeCloseTo(0.28);
      expect(run([high, baseLhr641, low]).value).toBeCloseTo(0.2);
      expect(run([high, baseLhr700, low]).value).toBeCloseTo(0.18);
      expect(run([high, baseLhr800, low]).value).toBeCloseTo(0.24);
      expect(run([high, baselhr930, low]).value).toBeCloseTo(0.23);
      expect(run([high, baselhr1010, low]).value).toBeCloseTo(0.21);
      expect(run([high, baselhr1140, low]).value).toBeCloseTo(0.32);
      expect(run([high, baselhr1200, low]).value).toBeCloseTo(0.34);
      expect(run([high, baselhr1261, low]).value).toBeCloseTo(0.27);
      expect(run([high, baselhr1360, low]).value).toBeCloseTo(0.65);
      expect(run([high, baselhr1380, low]).value).toBeCloseTo(0.66);
      expect(run([high, baselhr1390, low]).value).toBeCloseTo(0.64);
    });
  });

  describe('category_performance_min()', () => {
    const run = definitions.category_performance_min;

    it('should extract the min value', () => {
      const low = JSON.parse(JSON.stringify(baseLhr5));
      const high = JSON.parse(JSON.stringify(baseLhr5));
      low.categories.performance.score = 0.01;
      high.categories.performance.score = 0.99;
      expect(run([low, high, baseLhr5]).value).toBeCloseTo(0.01);
      expect(run([baseLhr6, low, high]).value).toBeCloseTo(0.01);
      expect(run([high, baseLhr62, low]).value).toBeCloseTo(0.01);
      expect(run([high, baseLhr641, low]).value).toBeCloseTo(0.01);
      expect(run([high, baseLhr700, low]).value).toBeCloseTo(0.01);
      expect(run([high, baseLhr800, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr930, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr1010, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr1140, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr1200, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr1261, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr1360, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr1380, low]).value).toBeCloseTo(0.01);
      expect(run([high, baselhr1390, low]).value).toBeCloseTo(0.01);
    });
  });

  describe('category_performance_max()', () => {
    const run = definitions.category_performance_max;

    it('should extract the max value', () => {
      const low = JSON.parse(JSON.stringify(baseLhr5));
      const high = JSON.parse(JSON.stringify(baseLhr5));
      low.categories.performance.score = 0.01;
      high.categories.performance.score = 0.99;
      expect(run([low, high, baseLhr5]).value).toBeCloseTo(0.99);
      expect(run([baseLhr6, low, high]).value).toBeCloseTo(0.99);
      expect(run([high, baseLhr62, low]).value).toBeCloseTo(0.99);
      expect(run([high, baseLhr641, low]).value).toBeCloseTo(0.99);
      expect(run([high, baseLhr700, low]).value).toBeCloseTo(0.99);
      expect(run([high, baseLhr800, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr930, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr1010, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr1140, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr1200, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr1261, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr1360, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr1380, low]).value).toBeCloseTo(0.99);
      expect(run([high, baselhr1390, low]).value).toBeCloseTo(0.99);
    });
  });

  describe('category_agentic-browsing_*()', () => {
    it('should extract the median, min, and max values', () => {
      const low = JSON.parse(JSON.stringify(baselhr1360));
      const high = JSON.parse(JSON.stringify(baselhr1360));
      low.categories['agentic-browsing'].score = 0.25;
      high.categories['agentic-browsing'].score = 0.75;
      expect(definitions['category_agentic-browsing_median']([baselhr1261]).value).toBe(-1);
      expect(
        definitions['category_agentic-browsing_median']([low, baselhr1360, high]).value
      ).toBeCloseTo(0.5);
      expect(
        definitions['category_agentic-browsing_min']([low, baselhr1360, high]).value
      ).toBeCloseTo(0.25);
      expect(
        definitions['category_agentic-browsing_max']([low, baselhr1360, high]).value
      ).toBeCloseTo(0.75);
    });
  });

  describe('auditgroup_a11y-aria_*()', () => {
    it('should extract the group count', () => {
      expect(definitions['auditgroup_a11y-aria_pass']([baseLhr5])).toEqual({value: 7});
      expect(definitions['auditgroup_a11y-aria_pass']([baseLhr6])).toEqual({value: 10});
      expect(definitions['auditgroup_a11y-aria_pass']([baseLhr62])).toEqual({value: 10});
      expect(definitions['auditgroup_a11y-aria_pass']([baseLhr641])).toEqual({value: 10});
      expect(definitions['auditgroup_a11y-aria_pass']([baseLhr700])).toEqual({value: 10});
      expect(definitions['auditgroup_a11y-aria_pass']([baseLhr800])).toEqual({value: 6});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr930])).toEqual({value: 8});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr1010])).toEqual({value: 8});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr1140])).toEqual({value: 9});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr1200])).toEqual({value: 12});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr1261])).toEqual({value: 12});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr1360])).toEqual({value: 11});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr1380])).toEqual({value: 10});
      expect(definitions['auditgroup_a11y-aria_pass']([baselhr1390])).toEqual({value: 10});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baseLhr5])).toEqual({value: 0});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baseLhr6])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baseLhr62])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baseLhr641])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baseLhr700])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baseLhr800])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr930])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr1010])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr1140])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr1200])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr1261])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr1360])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr1380])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-color-contrast_fail']([baselhr1390])).toEqual({value: 1});
      expect(definitions['auditgroup_a11y-aria_na']([baseLhr5])).toEqual({value: 0});
      expect(definitions['auditgroup_a11y-aria_na']([baseLhr6])).toEqual({value: 2});
      expect(definitions['auditgroup_a11y-aria_na']([baseLhr62])).toEqual({value: 2});
      expect(definitions['auditgroup_a11y-aria_na']([baseLhr641])).toEqual({value: 2});
      expect(definitions['auditgroup_a11y-aria_na']([baseLhr700])).toEqual({value: 7});
      expect(definitions['auditgroup_a11y-aria_na']([baseLhr800])).toEqual({value: 11});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr930])).toEqual({value: 9});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr1010])).toEqual({value: 9});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr1140])).toEqual({value: 9});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr1200])).toEqual({value: 9});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr1261])).toEqual({value: 9});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr1360])).toEqual({value: 9});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr1380])).toEqual({value: 10});
      expect(definitions['auditgroup_a11y-aria_na']([baselhr1390])).toEqual({value: 10});
    });
  });
});
