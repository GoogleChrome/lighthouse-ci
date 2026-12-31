/**
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 */
'use strict';

const {execFile} = require('child_process');
const {promisify} = require('util');
const path = require('path');

test('timeline hover card pointer interaction', async () => {
  // Puppeteer is ESM; run the browser check in Node using the Storybook server from Jest setup.
  await promisify(execFile)(
    process.execPath,
    ['--test', path.join(__dirname, 'hover-card-interaction.check.mjs')],
    {
      timeout: 30000,
    }
  );
}, 35000);
