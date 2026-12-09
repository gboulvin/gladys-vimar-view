// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Fields arrive resolved; a
// returned object holds the declared scalar `outputs`; a throw fails THIS
// action only. Never fire a scene event as a consequence of an action (a
// scene bound to it would loop): reads asked here are `silent`.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { FEATURE, KINDS } from './devices/kinds.js';

const logger = createLogger({ name: 'scenes' });

// Gladys shutter state values.
const SHUTTER_VALUES = { open: 1, close: 0, stop: -1 };

// Run a command on the feature `suffix` of the chosen device.
async function commandFeature(gladys, { hub, config }, externalId, suffix, value) {
  const object = hub.findObject(gladys, externalId);
  const def = object && KINDS[object.kindKey].features.find((f) => f.suffix === suffix);
  if (!def) {
    throw new Error(`This device does not support "${suffix}"`);
  }
  const ids = gladys.externalIds(object.kindKey, object.id);
  await hub.command(
    gladys,
    config,
    { external_id: ids.device },
    { external_id: ids.feature(suffix) },
    value,
  );
}

export const SCENE_ACTIONS = {
  async set_power(gladys, { fields, config, hub }) {
    logger.info(`Scene action set_power <- ${fields.device} ${fields.state}`);
    await commandFeature(
      gladys,
      { hub, config },
      fields.device,
      FEATURE.ON_OFF,
      fields.state === 'on' ? 1 : 0,
    );
    return { done: true };
  },

  async move_shutter(gladys, { fields, config, hub }) {
    logger.info(`Scene action move_shutter <- ${fields.device} ${fields.movement}`);
    const value = SHUTTER_VALUES[fields.movement];
    if (value === undefined) {
      throw new Error(`Unknown movement "${fields.movement}"`);
    }
    await commandFeature(gladys, { hub, config }, fields.device, FEATURE.SHUTTER, value);
    return { done: true };
  },

  async refresh_states(gladys, { config, hub }) {
    logger.info('Scene action refresh_states');
    return { devices_updated: await hub.refresh(gladys, config, { silent: true }) };
  },
};
