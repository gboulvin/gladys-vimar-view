// -----------------------------------------------------------------------------
// Client of the Vimar By-me / VIEW web server, on the local network.
//
// The web server speaks HTTPS with a self-signed certificate: the check is
// disabled for THIS host only (the one the user typed), never globally.
// Wire format: a login page that hands out a session id, then SOAP calls on
// /cgi-bin/dpadws. Everything protocol-specific lives in this file, behind
// four methods (login, listObjects, readStates, setValue), so the rest of the
// code and the tests never see XML. The transport is injectable: tests never
// touch the network.
// -----------------------------------------------------------------------------

import https from 'node:https';

const REQUEST_TIMEOUT_MS = 10_000;

/** Default transport: one HTTPS request, resolved as { status, body }. */
export function httpsRequest({ host, port, method, path, body }) {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        host,
        port,
        method,
        path,
        // Self-signed certificate of the local web server (see above).
        rejectUnauthorized: false,
        timeout: REQUEST_TIMEOUT_MS,
        headers: body ? { 'Content-Type': 'text/xml; charset=utf-8' } : {},
      },
      (res) => {
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, body: data }));
      },
    );
    req.on('timeout', () => req.destroy(new Error('Vimar web server timeout')));
    req.on('error', reject);
    req.end(body);
  });
}

const escapeXml = (text) => String(text).replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

const envelope = (service, payload) =>
  '<?xml version="1.0" encoding="UTF-8"?>' +
  '<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">' +
  `<soapenv:Body><${service} xmlns="urn:xmethods-dpadws">` +
  `<payload>${escapeXml(payload)}</payload><hashcode>NONE</hashcode>` +
  `<optionals>NONE</optionals></${service}></soapenv:Body></soapenv:Envelope>`;

/** Rows of a response: every `<row a="1" b="2"/>` as { a: '1', b: '2' }. */
export function parseRows(xml) {
  const rows = [];
  for (const [, attrs] of String(xml).matchAll(/<row\s+([^>]*?)\/?>/g)) {
    const row = {};
    for (const [, key, value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) {
      row[key] = value;
    }
    rows.push(row);
  }
  return rows;
}

export class VimarClient {
  constructor({ host, port = 443, username, password, request = httpsRequest }) {
    this.host = host;
    this.port = port;
    this.username = username;
    this.password = password;
    this.request = request;
    this.sessionId = null;
  }

  async login() {
    const query = new URLSearchParams({
      sessionid: '',
      username: this.username,
      password: this.password,
      remember: '0',
      op: 'login',
    });
    const { status, body } = await this.request({
      host: this.host,
      port: this.port,
      method: 'GET',
      path: `/vimarbyweb/modules/system/user_login.php?${query}`,
    });
    const sessionId = /<sessionid>([^<]+)<\/sessionid>/i.exec(body)?.[1];
    if (status !== 200 || !sessionId) {
      throw new Error('Vimar login refused: check the user name and password');
    }
    this.sessionId = sessionId;
  }

  // One SOAP call; a lost session (the web server expires it) is renewed once.
  async soap(service, payload, retry = true) {
    if (!this.sessionId) {
      await this.login();
    }
    const { status, body } = await this.request({
      host: this.host,
      port: this.port,
      method: 'POST',
      path: `/cgi-bin/dpadws?sessionid=${encodeURIComponent(this.sessionId)}`,
      body: envelope(service, payload),
    });
    if (status === 401 || status === 403) {
      this.sessionId = null;
      if (retry) {
        return this.soap(service, payload, false);
      }
    }
    if (status !== 200) {
      throw new Error(`Vimar web server answered HTTP ${status}`);
    }
    return body;
  }

  /** Every controllable object: [{ id, name, type }]. */
  async listObjects() {
    const xml = await this.soap(
      'service-databasesocketoperation',
      'SELECT ID, NAME, OBJECT_TYPE FROM DPADD_OBJECT WHERE IS_VISIBLE = 1',
    );
    return parseRows(xml).map((row) => ({ id: row.ID, name: row.NAME, type: row.OBJECT_TYPE }));
  }

  /** Current values: Map<objectId, { statusName: number }>. */
  async readStates() {
    const xml = await this.soap(
      'service-databasesocketoperation',
      'SELECT OBJECT_ID, STATUS_NAME, CURRENT_VALUE FROM DPADD_OBJECT_STATUS',
    );
    const states = new Map();
    for (const row of parseRows(xml)) {
      const values = states.get(row.OBJECT_ID) ?? {};
      values[row.STATUS_NAME] = Number(row.CURRENT_VALUE);
      states.set(row.OBJECT_ID, values);
    }
    return states;
  }

  async setValue(objectId, statusName, value) {
    await this.soap('service-runonelement', `SET ${objectId} ${statusName} ${Number(value)}`);
  }
}
