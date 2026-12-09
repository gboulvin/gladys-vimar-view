import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { VIMAR_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { config, makeHub } from './helpers.js';

const widget = WIDGETS[VIMAR_STATUS_WIDGET];

test('the content is valid in every state, and shows the device count', async () => {
  const gladys = createFakeGladys();
  const { hub } = makeHub();
  const unconfigured = await widget.get(gladys, { config: normalizeConfig(), hub });
  assert.deepEqual(validateWidgetContent(unconfigured), []);
  await hub.discover(config);
  await hub.refresh(gladys, config);
  const content = await widget.get(gladys, { config, hub });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].items[1].value, '4');
  hub.connected = false;
  const down = await widget.get(gladys, { config, hub });
  assert.equal(down.components[0].items[0].color, 'danger');
});

test('the refresh button reads the states and answers a short toast', async () => {
  const gladys = createFakeGladys();
  const { hub } = makeHub();
  await hub.discover(config);
  const message = await widget.action(gladys, {
    actionKey: 'refresh',
    params: {},
    settings: {},
    config,
    hub,
  });
  assert.ok(message.en && message.en.length <= 200);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, config, hub }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
