/**
 * @license Copyright 2026 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License"); you may not use this file except in compliance with the License. You may obtain a copy of the License at http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the License for the specific language governing permissions and limitations under the License.
 */
'use strict';

/* eslint-env jest */

const net = require('net');
const mysql = require('mysql2');
const SqlStorageMethod = require('../../../../src/api/storage/sql/sql.js');

const POSTGRES_SSL_REQUEST = Buffer.from([0, 0, 0, 8, 4, 210, 22, 47]);
const MYSQL_SSL_CAPABILITY = 0x800;

describe('sqlConnectionSsl', () => {
  // Fake servers that refuse TLS, so the drivers report whether they insisted on using it.
  const servers = {
    postgres: net.createServer(socket => {
      socket.on('error', () => {});
      socket.once('data', data => socket.end(data.equals(POSTGRES_SSL_REQUEST) ? 'N' : ''));
    }),
    mysql: mysql.createServer(connection => {
      connection.on('error', () => {});
      connection.serverHandshake({
        protocolVersion: 10,
        serverVersion: '8.0.0',
        connectionId: 1,
        statusFlags: 2,
        characterSet: 8,
        capabilityFlags: 0xffffff & ~MYSQL_SSL_CAPABILITY,
        authCallback: (_, callback) => callback(null, {message: 'Access denied'}),
      });
    }),
  };

  beforeAll(async () => {
    for (const server of Object.values(servers)) {
      await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    }
  });

  afterAll(async () => {
    for (const server of Object.values(servers)) {
      await new Promise(resolve => server.close(resolve));
    }
  });

  const connect = (sqlDialect, options, query = '') => {
    const server = servers[sqlDialect];
    const {port} = (server._server || server).address();
    return new SqlStorageMethod().initialize({
      storageMethod: 'sql',
      sqlDialect,
      sqlConnectionUrl: `${sqlDialect}://user:pass@127.0.0.1:${port}/db${query}`,
      ...options,
    });
  };

  const cases = [
    ['postgres', /does not support SSL/, /terminated unexpectedly/],
    ['mysql', /does not support secure connection/, /Access denied/],
  ];

  describe.each(cases)('%s', (dialect, sslError, plainError) => {
    it('should force use of SSL', async () => {
      await expect(connect(dialect, {sqlConnectionSsl: true})).rejects.toThrow(sslError);
    });

    it('should not use SSL by default', async () => {
      await expect(connect(dialect, {sqlConnectionSsl: false})).rejects.toThrow(plainError);
    });

    it('should prefer an explicit sqlDialectOptions.ssl', async () => {
      const options = {sqlConnectionSsl: true, sqlDialectOptions: {ssl: false}};
      await expect(connect(dialect, options)).rejects.toThrow(plainError);
    });

    it('should not modify the provided sqlDialectOptions', async () => {
      const sqlDialectOptions = {ssl: undefined};
      const options = {sqlConnectionSsl: true, sqlDialectOptions};
      await expect(connect(dialect, options)).rejects.toThrow(sslError);
      expect(sqlDialectOptions).toEqual({ssl: undefined});
    });
  });

  it('should prefer the sslmode of the postgres connection url', async () => {
    const connection = connect('postgres', {sqlConnectionSsl: true}, '?sslmode=disable');
    await expect(connection).rejects.toThrow(/terminated unexpectedly/);
  });
});
