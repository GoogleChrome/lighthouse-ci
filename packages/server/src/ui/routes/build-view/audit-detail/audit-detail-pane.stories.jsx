/**
 * @license Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */

import {h} from 'preact';
import {action} from '@storybook/addon-actions';
import {computeAuditGroups} from '../lhr-comparison';
import {AuditDetailPane} from './audit-detail-pane';
import lhr5A_ from '../../../../../test/fixtures/lh-5-6-0-verge-a.json';
import lhr5B_ from '../../../../../test/fixtures/lh-5-6-0-verge-b.json';
import lhr6A_ from '../../../../../test/fixtures/lh-6-0-0-coursehero-a.json';
import lhr6B_ from '../../../../../test/fixtures/lh-6-0-0-coursehero-b.json';
import lhr62A_ from '../../../../../test/fixtures/lh-6-2-0-coursehero-a.json';
import lhr62B_ from '../../../../../test/fixtures/lh-6-2-0-coursehero-b.json';
import lhr641A_ from '../../../../../test/fixtures/lh-6-4-1-coursehero-a.json';
import lhr641B_ from '../../../../../test/fixtures/lh-6-4-1-coursehero-b.json';
import lhr700A_ from '../../../../../test/fixtures/lh-7-0-0-coursehero-a.json';
import lhr700B_ from '../../../../../test/fixtures/lh-7-0-0-coursehero-b.json';
import lhr800A_ from '../../../../../test/fixtures/lh-8-0-0-coursehero-a.json';
import lhr800B_ from '../../../../../test/fixtures/lh-8-0-0-coursehero-b.json';
import lhr930A_ from '../../../../../test/fixtures/lh-9-3-0-coursehero-a.json';
import lhr930B_ from '../../../../../test/fixtures/lh-9-3-0-coursehero-b.json';
import lhr1010A_ from '../../../../../test/fixtures/lh-10-1-0-coursehero-a.json';
import lhr1010B_ from '../../../../../test/fixtures/lh-10-1-0-coursehero-b.json';
import lhr1140A_ from '../../../../../test/fixtures/lh-11-4-0-coursehero-a.json';
import lhr1140B_ from '../../../../../test/fixtures/lh-11-4-0-coursehero-b.json';
import lhr1200A_ from '../../../../../test/fixtures/lh-12-0-0-coursehero-a.json';
import lhr1200B_ from '../../../../../test/fixtures/lh-12-0-0-coursehero-b.json';
import lhr1261A_ from '../../../../../test/fixtures/lh-12-6-1-coursehero-a.json';
import lhr1261B_ from '../../../../../test/fixtures/lh-12-6-1-coursehero-b.json';
import lhr1360A_ from '../../../../../test/fixtures/lh-13-6-0-coursehero-a.json';
import lhr1360B_ from '../../../../../test/fixtures/lh-13-6-0-coursehero-b.json';
import lhr1380A_ from '../../../../../test/fixtures/lh-13-8-0-coursehero-a.json';
import lhr1380B_ from '../../../../../test/fixtures/lh-13-8-0-coursehero-b.json';
import lhr1390A_ from '../../../../../test/fixtures/lh-13-9-0-coursehero-a.json';
import lhr1390B_ from '../../../../../test/fixtures/lh-13-9-0-coursehero-b.json';
import lhrSubitemsA_ from '../../../../../test/fixtures/lh-subitems-a.json';
import lhrSubitemsB_ from '../../../../../test/fixtures/lh-subitems-b.json';
import lhrPsi800A_ from '../../../../../test/fixtures/psi-8-0-0-dkdev-a.json';
import lhrPsi800B_ from '../../../../../test/fixtures/psi-8-0-0-dkdev-b.json';

export default {
  title: 'Build View/Audit Detail Pane',
  component: AuditDetailPane,
};

const lhr5A = /** @type {any} */ (lhr5A_);
const lhr5B = /** @type {any} */ (lhr5B_);
const lhr6A = /** @type {any} */ (lhr6A_);
const lhr6B = /** @type {any} */ (lhr6B_);
const lhr62A = /** @type {any} */ (lhr62A_);
const lhr62B = /** @type {any} */ (lhr62B_);
const lhr641A = /** @type {any} */ (lhr641A_);
const lhr641B = /** @type {any} */ (lhr641B_);
const lhr700A = /** @type {any} */ (lhr700A_);
const lhr700B = /** @type {any} */ (lhr700B_);
const lhr800A = /** @type {any} */ (lhr800A_);
const lhr800B = /** @type {any} */ (lhr800B_);
const lhr930A = /** @type {any} */ (lhr930A_);
const lhr930B = /** @type {any} */ (lhr930B_);
const lhr1010A = /** @type {any} */ (lhr1010A_);
const lhr1010B = /** @type {any} */ (lhr1010B_);
const lhr1140A = /** @type {any} */ (lhr1140A_);
const lhr1140B = /** @type {any} */ (lhr1140B_);
const lhr1200A = /** @type {any} */ (lhr1200A_);
const lhr1200B = /** @type {any} */ (lhr1200B_);
const lhr1261A = /** @type {any} */ (lhr1261A_);
const lhr1261B = /** @type {any} */ (lhr1261B_);
const lhr1360A = /** @type {any} */ (lhr1360A_);
const lhr1360B = /** @type {any} */ (lhr1360B_);
const lhr1380A = /** @type {any} */ (lhr1380A_);
const lhr1380B = /** @type {any} */ (lhr1380B_);
const lhr1390A = /** @type {any} */ (lhr1390A_);
const lhr1390B = /** @type {any} */ (lhr1390B_);
const lhrSubitemsA = /** @type {any} */ (lhrSubitemsA_);
const lhrSubitemsB = /** @type {any} */ (lhrSubitemsB_);
const lhrPsi800A = /** @type {any} */ (lhrPsi800A_);
const lhrPsi800B = /** @type {any} */ (lhrPsi800B_);

const auditPairs5 = createAuditPairs(lhr5A, lhr5B);
const auditPairs6 = createAuditPairs(lhr6A, lhr6B);
const auditPairs62 = createAuditPairs(lhr62A, lhr62B);
const auditPairs641 = createAuditPairs(lhr641A, lhr641B);
const auditPairs700 = createAuditPairs(lhr700A, lhr700B);
const auditPairs800 = createAuditPairs(lhr800A, lhr800B);
const auditPairs930 = createAuditPairs(lhr930A, lhr930B);
const auditPairs1010 = createAuditPairs(lhr1010A, lhr1010B);
const auditPairs1140 = createAuditPairs(lhr1140A, lhr1140B);
const auditPairs1200 = createAuditPairs(lhr1200A, lhr1200B);
const auditPairs1261 = createAuditPairs(lhr1261A, lhr1261B);
const auditPairs1360 = createAuditPairs(lhr1360A, lhr1360B);
const auditPairs1380 = createAuditPairs(lhr1380A, lhr1380B);
const auditPairs1390 = createAuditPairs(lhr1390A, lhr1390B);
const auditPairsPsi800 = createAuditPairs(lhrPsi800A, lhrPsi800B);
const auditPairsSubitems = createAuditPairs(lhrSubitemsA, lhrSubitemsB, {
  filter: pair =>
    [
      'third-party-summary',
      'third-party-facades',
      'valid-source-maps',
      'unused-javascript',
      'legacy-javascript',
    ].includes(pair.audit.id || ''),
});
const lhr1261ChecklistDiffB = JSON.parse(JSON.stringify(lhr1261B));
lhr1261ChecklistDiffB.audits[
  'document-latency-insight'
].details.items.serverResponseIsFast.value = false;
const auditPairsListAndChecklist = createAuditPairs(lhr1261A, lhr1261ChecklistDiffB, {
  filter: pair =>
    [
      'largest-contentful-paint-element',
      'cls-culprits-insight',
      'document-latency-insight',
      'lcp-phases-insight',
    ].includes(pair.audit.id || ''),
});

export const Default = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs5[0].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs5}
    baseLhr={lhr5B}
  />
);

export const Version6 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs6[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs6}
    baseLhr={lhr6B}
  />
);

export const Version62 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs62[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs62}
    baseLhr={lhr62B}
  />
);

export const Version641 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs641[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs641}
    baseLhr={lhr641B}
  />
);

export const Version700 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs700[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs700}
    baseLhr={lhr700B}
  />
);

export const Version800 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs800[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs800}
    baseLhr={lhr800B}
  />
);

export const Version930 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs930[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs930}
    baseLhr={lhr930B}
  />
);

export const Version1010 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs1010[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs1010}
    baseLhr={lhr1010B}
  />
);

export const Version1140 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs1140[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs1140}
    baseLhr={lhr1140B}
  />
);

export const Version1200 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs1200[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs1200}
    baseLhr={lhr1200B}
  />
);

export const Version1261 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs1261[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs1261}
    baseLhr={lhr1261B}
  />
);

export const Version1360 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs1360[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs1360}
    baseLhr={lhr1360B}
  />
);

export const Version1380 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs1380[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs1380}
    baseLhr={lhr1380B}
  />
);

export const Version1390 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairs1390[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairs1390}
    baseLhr={lhr1390B}
  />
);

export const VersionPsi800 = () => (
  <AuditDetailPane
    selectedAuditId={auditPairsPsi800[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairsPsi800}
    baseLhr={lhrPsi800B}
  />
);

export const VersionSubitems = () => (
  <AuditDetailPane
    selectedAuditId={auditPairsSubitems[1].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairsSubitems}
    baseLhr={lhrSubitemsA}
  />
);

export const VersionListAndChecklist = () => (
  <AuditDetailPane
    selectedAuditId={auditPairsListAndChecklist[0].audit.id || ''}
    setSelectedAuditId={action('setSelectedAuditId')}
    pairs={auditPairsListAndChecklist}
    baseLhr={lhr1261ChecklistDiffB}
  />
);

/** @param {LHCI.AuditPair} pair */
function forceDeterministicResults(pair) {
  /** @param {Record<string, any>} item */
  function forceBrokenImage(item) {
    if (item.url) item.url = item.url.replace(/https?:\/\/(.*?)\//, 'chrome://$1/');
  }

  /** @param {LH.AuditResult} audit */
  function forceAudit(audit) {
    if (audit.details) {
      const headings = JSON.stringify(audit.details.headings) || '';
      const hasThumbnailItem = headings.includes('thumbnail');
      if (hasThumbnailItem && audit.details.items) audit.details.items.forEach(forceBrokenImage);
    }
  }

  forceAudit(pair.audit);
  if (pair.baseAudit) forceAudit(pair.baseAudit);
}

/**
 * @param {LH.Result} lhrA
 * @param {LH.Result} lhrB
 * @param {{sample?: boolean, filter?: (pair: LHCI.AuditPair, i: number) => boolean}} [options]
 * @return {Array<LHCI.AuditPair>}
 */
function createAuditPairs(lhrA, lhrB, options) {
  const {sample = true, filter} = options || {};
  return computeAuditGroups(lhrA, lhrB, {percentAbsoluteDeltaThreshold: 0.05})
    .filter(group => !group.showAsUnchanged)
    .map(group => group.pairs)
    .reduce((a, b) => a.concat(b))
    .filter((pair, i) => {
      forceDeterministicResults(pair);

      if (filter) return filter(pair, i);
      // A superlong set of details that breaks diff comparisons, always discard.
      if (pair.audit.id === 'uses-long-cache-ttl') return false;
      // If we're sampling, then keep half of them.
      if (sample) return i % 2 === 0;
      // Otherwise return them all.
      return true;
    });
}
