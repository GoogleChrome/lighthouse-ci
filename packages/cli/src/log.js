/**
 * @license Copyright 2026 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

const reset = '\x1B[0m';
const isWindows = process.platform === 'win32';

/**
 * @param {string|number} str
 * @return {string}
 */
function greenify(str) {
  return `\x1B[32m${str}${reset}`;
}

/**
 * @param {string|number} str
 * @return {string}
 */
function redify(str) {
  return `\x1B[31m${str}${reset}`;
}

module.exports = {
  bold: '\x1B[1m',
  dim: '\x1B[2m',
  cross: isWindows ? '\u00D7' : '✘',
  reset,
  greenify,
  redify,
};
