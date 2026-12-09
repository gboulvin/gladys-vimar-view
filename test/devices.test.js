import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  CONNECTION_LOST_TRIGGER,
  CONNECTION_RESTORED_TRIGGER,
  DEVICE_CHANGED_TRIGGER,
} from '../src/devices/index.js';
import { config, makeHub } from './helpers.js';

async function ready() {
  const gladys = createFakeGladys();
  const { hub, client } = makeHub();
  await hub.discover(config);
  return { gladys, hub, client };
}

test('only the supported Vimar objects become devices', async () => {
  const { gladys, hub } = await ready();
  const devices = hub.buildDiscoveredDevices(gladys);
  assert.deepEqual(
    devices.map((d) => d.name),
    ['Living room light', 'Desk dimmer', 'Coffee plug', 'Bedroom shutter'],
  );
});

test('Gladys accepts the discovery payload, external ids come from the Vimar id', async () => {
  const { gladys, hub } = await ready();
  await gladys.publishDiscoveredDevices(hub.buildDiscoveredDevices(gladys));
  assert.equal(gladys.fake.discoveredDevices.length, 4);
  assert.equal(
    gladys.fake.discoveredDevices[0].external_id,
    gladys.externalIds('light', '10').device,
  );
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { gladys, hub } = await ready();
  for (const device of hub.buildDiscoveredDevices(gladys)) {
    for (const f of device.features) {
      const where = `${device.name} / ${f.name}`;
      assert.ok(f.name, `${where}: name`);
      assert.ok(
        Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max,
        `${where}: range`,
      );
      assert.equal(typeof f.read_only, 'boolean', `${where}: read_only`);
      assert.equal(typeof f.has_feedback, 'boolean', `${where}: has_feedback`);
    }
  }
});

test('refresh publishes the states and fires no event on the first read', async () => {
  const { gladys, hub } = await ready();
  assert.equal(await hub.refresh(gladys, config), 3);
  const ids = gladys.externalIds('dimmer', '11');
  assert.deepEqual(
    gladys.fake.states.find((s) => s.device_feature_external_id === ids.feature('brightness'))
      ?.state,
    40,
  );
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a change made outside Gladys fires device_changed, a command of ours does not', async () => {
  const { gladys, hub, client } = await ready();
  await hub.refresh(gladys, config);
  client.states.set('10', { 'On/Off': 1 });
  await hub.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, DEVICE_CHANGED_TRIGGER);
  assert.deepEqual(event.data, {
    device: gladys.externalIds('light', '10').device,
    device_name: 'Living room light',
    value: 1,
  });

  const ids = gladys.externalIds('light', '12');
  await hub.command(
    gladys,
    config,
    { external_id: gladys.externalIds('plug', '12').device },
    { external_id: gladys.externalIds('plug', '12').feature('on-off') },
    1,
  );
  client.states.set('12', { 'On/Off': 1 });
  await hub.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'own command is not a change');
  assert.ok(ids);
});

test('commands are translated to Vimar statuses', async () => {
  const { gladys, hub, client } = await ready();
  const dim = gladys.externalIds('dimmer', '11');
  await hub.command(
    gladys,
    config,
    { external_id: dim.device },
    { external_id: dim.feature('brightness') },
    150,
  );
  const shutter = gladys.externalIds('shutter', '13');
  await hub.command(
    gladys,
    config,
    { external_id: shutter.device },
    { external_id: shutter.feature('shutter') },
    1,
  );
  assert.deepEqual(client.commands, [
    ['11', 'Dimmer', 100],
    ['13', 'Up/Down', 1],
  ]);
});

test('commanding an unknown device fails', async () => {
  const { gladys, hub } = await ready();
  await assert.rejects(
    hub.command(gladys, config, { external_id: 'nope' }, { external_id: 'x' }, 1),
    /Unknown device/,
  );
});

test('connection loss and recovery are reported and fire their triggers', async () => {
  const { gladys, hub, client } = await ready();
  await hub.refresh(gladys, config);
  client.down = true;
  await assert.rejects(hub.refresh(gladys, config), /down/);
  client.down = false;
  await hub.refresh(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [CONNECTION_LOST_TRIGGER, CONNECTION_RESTORED_TRIGGER],
  );
});

test('poll reads at the configured interval only', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const { gladys, hub } = await ready();
  const slow = { ...config, poll_frequency: 300 };
  assert.equal(await hub.poll(gladys, slow), true);
  t.mock.timers.tick(60_000);
  assert.equal(await hub.poll(gladys, slow), false);
  t.mock.timers.tick(250_000);
  assert.equal(await hub.poll(gladys, slow), true);
  assert.equal(await hub.poll(gladys, { ...slow, host: '' }), false, 'unconfigured');
});
