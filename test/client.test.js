import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VimarClient, parseRows } from '../src/vimar/client.js';

const ok = (body) => ({ status: 200, body });

function clientWith(handler) {
  const calls = [];
  const request = async (req) => {
    calls.push(req);
    return handler(req, calls.length);
  };
  return { calls, client: new VimarClient({ host: 'h', username: 'u', password: 'p&1', request }) };
}

test('parseRows reads the attributes of every row', () => {
  assert.deepEqual(parseRows('<r><row a="1" b="x y"/><row a="2"></row></r>'), [
    { a: '1', b: 'x y' },
    { a: '2' },
  ]);
});

test('login escapes the credentials and keeps the session id', async () => {
  const { client, calls } = clientWith(() => ok('<sessionid>abc</sessionid>'));
  await client.login();
  assert.equal(client.sessionId, 'abc');
  assert.match(calls[0].path, /password=p%261/);
});

test('a refused login throws without leaking the password', async () => {
  const { client } = clientWith(() => ok('<error/>'));
  await assert.rejects(
    client.login(),
    (err) => /Vimar login refused/.test(err.message) && !err.message.includes('p&1'),
  );
});

test('listObjects and readStates parse the SOAP answers', async () => {
  const { client } = clientWith((req) =>
    req.method === 'GET'
      ? ok('<sessionid>s</sessionid>')
      : ok(
          req.body.includes('DPADD_OBJECT_STATUS')
            ? '<row OBJECT_ID="1" STATUS_NAME="On/Off" CURRENT_VALUE="1"/><row OBJECT_ID="1" STATUS_NAME="Dimmer" CURRENT_VALUE="30"/>'
            : '<row ID="1" NAME="Lamp" OBJECT_TYPE="CH_Main_Automation"/>',
        ),
  );
  assert.deepEqual(await client.listObjects(), [
    { id: '1', name: 'Lamp', type: 'CH_Main_Automation' },
  ]);
  assert.deepEqual(await client.readStates(), new Map([['1', { 'On/Off': 1, Dimmer: 30 }]]));
});

test('an expired session is renewed once', async () => {
  let soapCalls = 0;
  const { client, calls } = clientWith((req) => {
    if (req.method === 'GET') return ok('<sessionid>s</sessionid>');
    soapCalls += 1;
    return soapCalls === 1 ? { status: 401, body: '' } : ok('');
  });
  await client.setValue('1', 'On/Off', 1);
  assert.equal(calls.filter((c) => c.method === 'GET').length, 2);
});
