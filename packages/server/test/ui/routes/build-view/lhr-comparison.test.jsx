/** @jest-environment jsdom */

/**
 * @license Copyright 2019 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */

/* eslint-env jest */

import {h} from 'preact';
import {computeAuditGroups} from '../../../../src/ui/routes/build-view/lhr-comparison.jsx';
import {LhrComparisonScores} from '../../../../src/ui/routes/build-view/lhr-comparison-scores.jsx';
import {
  swapLocaleWithMessages,
  resolveLocaleFile,
  hasIcuMessagePaths,
  formatLocaleOptionLabel,
} from '../../../../src/ui/routes/build-view/lhr-locale.jsx';
import {render, cleanup} from '../../../test-utils.js';

jest.mock('../../../../src/ui/layout/page');

afterEach(cleanup);

describe('LhrComparison', () => {
  describe('computeAuditGroups', () => {
    let audits;
    let categoryGroups;
    let categories;

    beforeEach(() => {
      audits = {
        tti: {name: 'Interactive', score: 1},
        badimages: {name: 'Bad images', score: 1},
        debugdata: {name: 'Debug data', score: 1},
      };

      categoryGroups = {
        metrics: {title: 'Metrics'},
        opportunites: {title: 'Opportunities'},
        images: {title: 'Images'},
      };

      categories = {
        performance: {
          title: 'Performance',
          auditRefs: [
            {id: 'tti', group: 'metrics'},
            {id: 'badimages', group: 'opportunites'},
            {id: 'debugdata'},
          ],
        },
        a11y: {
          title: 'Accessibility',
          auditRefs: [
            {id: 'badimages', group: 'images'},
            {id: 'debugdata', group: 'missing'},
          ],
        },
        seo: {
          title: 'SEO',
          description: 'SEO description',
          auditRefs: [{id: 'badimages'}],
        },
      };
    });

    it('should return the audit groups', () => {
      const lhr = {audits, categories, categoryGroups};

      expect(computeAuditGroups(lhr)).toEqual([
        {
          group: {id: 'metrics', title: 'Metrics'},
          id: 'metrics',
          pairs: [
            {
              audit: {id: 'tti', name: 'Interactive', score: 1},
              baseAudit: undefined,
              diffs: [],
              group: {id: 'metrics', title: 'Metrics'},
              maxSeverity: 0,
            },
          ],
          showAsUnchanged: false,
        },
        {
          group: {id: 'opportunites', title: 'Opportunities'},
          id: 'opportunites',
          pairs: [
            {
              audit: {id: 'badimages', name: 'Bad images', score: 1},
              baseAudit: undefined,
              diffs: [],
              group: {id: 'opportunites', title: 'Opportunities'},
              maxSeverity: 0,
            },
          ],
          showAsUnchanged: false,
        },
        {
          group: {id: 'images', title: 'Images'},
          id: 'images',
          pairs: [
            {
              audit: {id: 'badimages', name: 'Bad images', score: 1},
              baseAudit: undefined,
              diffs: [],
              group: {id: 'images', title: 'Images'},
              maxSeverity: 0,
            },
          ],
          showAsUnchanged: false,
        },
        {
          group: {id: 'category:seo', title: 'SEO', description: 'SEO description'},
          id: 'category:seo',
          pairs: [
            {
              audit: {id: 'badimages', name: 'Bad images', score: 1},
              baseAudit: undefined,
              diffs: [],
              group: {id: 'category:seo', title: 'SEO', description: 'SEO description'},
              maxSeverity: 0,
            },
          ],
          showAsUnchanged: false,
        },
      ]);
    });

    it('should compute the diffs', () => {
      const audits2 = JSON.parse(JSON.stringify(audits));
      Object.values(audits2).forEach(audit => (audit.score = 0));
      const lhr1 = {audits, categories, categoryGroups};
      const lhr2 = {audits: audits2, categories, categoryGroups};
      const actual = computeAuditGroups(lhr1, lhr2);
      expect(actual).toHaveLength(4);
      expect(actual[0].pairs).toEqual([
        {
          audit: {
            id: 'tti',
            name: 'Interactive',
            score: 1,
          },
          baseAudit: {
            name: 'Interactive',
            score: 0,
          },
          diffs: [
            {
              auditId: '',
              baseValue: 0,
              compareValue: 1,
              type: 'score',
            },
          ],
          group: {
            id: 'metrics',
            title: 'Metrics',
          },
          maxSeverity: expect.any(Number),
        },
      ]);
    });

    it('should render groups without diffs as showAsUnchanged=true', () => {
      const lhr = {audits, categories, categoryGroups};
      expect(computeAuditGroups(lhr, lhr)).toEqual([
        {
          group: {
            id: 'unchanged:performance',
            title: 'Unchanged Audits - Performance',
          },
          id: 'unchanged:performance',
          pairs: [
            {
              audit: {
                id: 'tti',
                name: 'Interactive',
                score: 1,
              },
              baseAudit: {
                name: 'Interactive',
                score: 1,
              },
              diffs: [],
              group: {
                id: 'metrics',
                title: 'Metrics',
              },
              maxSeverity: 0,
            },
            {
              audit: {
                id: 'badimages',
                name: 'Bad images',
                score: 1,
              },
              baseAudit: {
                name: 'Bad images',
                score: 1,
              },
              diffs: [],
              group: {
                id: 'opportunites',
                title: 'Opportunities',
              },
              maxSeverity: 0,
            },
          ],
          showAsUnchanged: true,
        },
        {
          group: {
            id: 'unchanged:a11y',
            title: 'Unchanged Audits - Accessibility',
          },
          id: 'unchanged:a11y',
          pairs: [
            {
              audit: {
                id: 'badimages',
                name: 'Bad images',
                score: 1,
              },
              baseAudit: {
                name: 'Bad images',
                score: 1,
              },
              diffs: [],
              group: {
                id: 'images',
                title: 'Images',
              },
              maxSeverity: 0,
            },
          ],
          showAsUnchanged: true,
        },
        {
          group: {
            id: 'unchanged:seo',
            title: 'Unchanged Audits - SEO',
          },
          id: 'unchanged:seo',
          pairs: [
            {
              audit: {
                id: 'badimages',
                name: 'Bad images',
                score: 1,
              },
              baseAudit: {
                name: 'Bad images',
                score: 1,
              },
              diffs: [],
              group: {
                description: 'SEO description',
                id: 'category:seo',
                title: 'SEO',
              },
              maxSeverity: 0,
            },
          ],
          showAsUnchanged: true,
        },
      ]);
    });
  });

  describe('lhr-locale', () => {
    it('should resolve locale aliases to canonical locale files', () => {
      expect(resolveLocaleFile('en')).toEqual('en-US');
      expect(resolveLocaleFile('en-AU')).toEqual('en-GB');
      expect(resolveLocaleFile('es-MX')).toEqual('es-419');
      expect(resolveLocaleFile('fr-FR')).toEqual('fr');
      expect(resolveLocaleFile('fr')).toEqual('fr');
    });

    it('should format locale option labels with native and current locale names', () => {
      expect(formatLocaleOptionLabel('en-US', 'en-US')).toEqual('American English');
      expect(formatLocaleOptionLabel('fr', 'en-US')).toEqual('français – French');
      expect(formatLocaleOptionLabel('ja', 'en-US')).toEqual('日本語 – Japanese');
    });

    it('should detect whether an LHR has icuMessagePaths', () => {
      expect(hasIcuMessagePaths(undefined)).toEqual(false);
      expect(hasIcuMessagePaths(/** @type {any} */ ({i18n: {icuMessagePaths: {}}})).valueOf()).toEqual(
        false
      );
      expect(
        hasIcuMessagePaths(
          /** @type {any} */ ({
            i18n: {icuMessagePaths: {'core/config/default-config.js | title': ['title']}},
          })
        )
      ).toEqual(true);
    });

    it('should swap locale strings for both modern and legacy icuMessagePaths', () => {
      /** @type {any} */
      const lhr = {
        configSettings: {locale: 'en-US'},
        categories: {
          performance: {title: 'Performance'},
        },
        audits: {
          'first-contentful-paint': {
            title: 'First Contentful Paint',
            displayValue: '1.5 s',
          },
        },
        i18n: {
          icuMessagePaths: {
            'lighthouse-core/config/default-config.js | performanceCategoryTitle': [
              'categories.performance.title',
            ],
            'core/lib/i18n/i18n.js | seconds': [
              {
                path: 'audits[first-contentful-paint].displayValue',
                values: {timeInMs: 1500},
              },
            ],
          },
          rendererFormattedStrings: {},
        },
      };

      const frMessages = {
        'core/config/default-config.js | performanceCategoryTitle': {
          message: 'Performances',
        },
        'core/lib/i18n/i18n.js | seconds': {
          message: '{timeInMs, number, seconds}\xa0s',
        },
        'report/renderer/report-utils.js | passedAuditsGroupTitle': {
          message: 'Audits réussis',
        },
      };

      const localized = swapLocaleWithMessages(lhr, 'fr', frMessages);
      expect(localized.configSettings.locale).toEqual('fr');
      expect(localized.categories.performance.title).toEqual('Performances');
      expect(localized.audits['first-contentful-paint'].displayValue).toEqual('1,5\xa0s');
      expect(localized.i18n.rendererFormattedStrings).toEqual({
        passedAuditsGroupTitle: 'Audits réussis',
      });
    });
  });

  describe('LhrComparisonScores', () => {
    it('should only show score changes when both categories have a score', () => {
      const lhr = {
        categories: {
          performance: {title: 'Performance', score: 0.9},
          informative: {title: 'Informative', score: null},
          unavailable: {title: 'Unavailable', score: NaN},
          missing: {title: 'Missing'},
          zero: {title: 'Zero', score: 0},
          custom: {title: 'Plugin category with a long title', score: 0.7},
        },
      };
      const baseLhr = {
        categories: {
          performance: {score: null},
          informative: {score: 0.8},
          unavailable: {score: 0.4},
          missing: {score: null},
          zero: {score: 0.5},
          custom: {score: 0},
        },
      };

      const {container} = render(<LhrComparisonScores lhr={lhr} baseLhr={baseLhr} />);
      const items = container.querySelectorAll('.lhr-comparison-scores-item');
      const scores = Array.from(items, item => ({
        score: item.querySelector('.gauge').textContent,
        arc: Boolean(item.querySelector('.gauge-arc')),
        delta: item.querySelector('.score-delta-badge')?.textContent,
      }));

      expect(container.innerHTML).not.toContain('NaN');
      expect(scores).toEqual([
        {score: '90', arc: true, delta: undefined},
        {score: 'N/A', arc: false, delta: undefined},
        {score: 'N/A', arc: false, delta: undefined},
        {score: 'N/A', arc: false, delta: undefined},
        {score: '0', arc: true, delta: '-50'},
        {score: '70', arc: true, delta: '+70'},
      ]);
    });
  });
});
