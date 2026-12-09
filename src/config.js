// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user in Gladys from the
// `config_schema` of the manifest. This module provides the defaults and
// normalizes the received object so the rest of the code never meets
// `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  host: '',
  port: 443,
  username: '',
  password: '',
  // Seconds between two reads of the web server. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls.
  poll_frequency: 60,
};

/** True when the connection settings are filled in. */
export function isConfigured(config) {
  return Boolean(config.host && config.username && config.password);
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    // The host is typed by hand: drop the scheme and the trailing slash.
    host: String(raw.host ?? '')
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/+$/, ''),
    port: Number(raw.port ?? DEFAULT_CONFIG.port),
    username: String(raw.username ?? ''),
    password: String(raw.password ?? ''),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}
