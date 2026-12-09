import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig cleans the address and coerces numbers from a form', () => {
  const config = normalizeConfig({
    host: ' https://192.168.1.50/ ',
    port: '8443',
    poll_frequency: '120',
  });
  assert.equal(config.host, '192.168.1.50');
  assert.equal(config.port, 8443);
  assert.equal(config.poll_frequency, 120);
});

test('isConfigured needs the address and the credentials', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ host: 'h', username: 'u' })), false);
  assert.equal(isConfigured(normalizeConfig({ host: 'h', username: 'u', password: 'p' })), true);
});
