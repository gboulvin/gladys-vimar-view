import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { config, makeHub } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const outputKeys = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

async function ready() {
  const gladys = createFakeGladys();
  const { hub, client } = makeHub();
  await hub.discover(config);
  return { gladys, hub, client };
}

test('set_power switches a light and returns declared outputs', async () => {
  const { gladys, hub, client } = await ready();
  const out = await SCENE_ACTIONS.set_power(gladys, {
    fields: { device: gladys.externalIds('light', '10').device, state: 'on' },
    config,
    hub,
  });
  assert.deepEqual(client.commands, [['10', 'On/Off', 1]]);
  assert.deepEqual(Object.keys(out), outputKeys('set_power'));
});

test('set_power fails on a shutter, which has no on/off', async () => {
  const { gladys, hub } = await ready();
  await assert.rejects(
    SCENE_ACTIONS.set_power(gladys, {
      fields: { device: gladys.externalIds('shutter', '13').device, state: 'on' },
      config,
      hub,
    }),
    /does not support/,
  );
});

test('move_shutter sends the movement', async () => {
  const { gladys, hub, client } = await ready();
  const device = gladys.externalIds('shutter', '13').device;
  await SCENE_ACTIONS.move_shutter(gladys, { fields: { device, movement: 'close' }, config, hub });
  await SCENE_ACTIONS.move_shutter(gladys, { fields: { device, movement: 'stop' }, config, hub });
  assert.deepEqual(client.commands, [
    ['13', 'Up/Down', 2],
    ['13', 'Up/Down', 0],
  ]);
  await assert.rejects(
    SCENE_ACTIONS.move_shutter(gladys, { fields: { device, movement: 'x' }, config, hub }),
    /Unknown movement/,
  );
});

test('refresh_states is silent: a scene never fires an event of its own', async () => {
  const { gladys, hub, client } = await ready();
  await hub.refresh(gladys, config);
  client.states.set('10', { 'On/Off': 1 });
  const out = await SCENE_ACTIONS.refresh_states(gladys, { config, hub });
  assert.deepEqual(out, { devices_updated: 3 });
  assert.deepEqual(Object.keys(out), outputKeys('refresh_states'));
  assert.equal(gladys.fake.sceneEvents.length, 0);
});
