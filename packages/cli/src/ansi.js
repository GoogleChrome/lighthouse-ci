/**
 * @license Copyright 2026 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

const isWindows = process.platform === 'win32';

const green = '\x1B[32m';
const red = '\x1B[31m';
const reset = '\x1B[0m';
const bold = '\x1b[1m';
const dim = '\x1b[2m';
const cross = isWindows ? '\u00D7' : '✘';

/** @param {string | number} str */
const greenify = str => `${green}${str}${reset}`;

/** @param {string | number} str */
const redify = str => `${red}${str}${reset}`;

module.exports = {
  bold,
  dim,
  cross,
  reset,
  greenify,
  redify,
};
