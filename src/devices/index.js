// -----------------------------------------------------------------------------
// Device registry: the Vimar objects found on the web server, published to
// Gladys, kept in sync by polling, and commanded.
//
// Devices are DYNAMIC (what the installation holds), so, unlike a fixed
// catalogue, they live in a Hub instance built at runtime. The external id of
// a device is built from the Vimar object id (stable on the installation),
// never from its name: the user can rename it freely.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { VimarClient } from '../vimar/client.js';
import { KINDS, kindOfVimarType } from './kinds.js';

// Keys of the manifest `scene_triggers`.
export const DEVICE_CHANGED_TRIGGER = 'device_changed';
export const CONNECTION_LOST_TRIGGER = 'connection_lost';
export const CONNECTION_RESTORED_TRIGGER = 'connection_restored';
export const SCENE_TRIGGER_KEYS = [
  DEVICE_CHANGED_TRIGGER,
  CONNECTION_LOST_TRIGGER,
  CONNECTION_RESTORED_TRIGGER,
];

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class Hub {
  constructor({ createClient = (config) => new VimarClient(config) } = {}) {
    this.createClient = createClient;
    this.client = null;
    this.clientKey = null;
    // Vimar object id -> { id, name, type, kindKey }
    this.objects = new Map();
    // Vimar object id -> last { featureSuffix: value } published
    this.known = new Map();
    // null until the first attempt, then true / false
    this.connected = null;
    this.lastRead = 0;
  }

  /** The client for the current settings (rebuilt when they change). */
  clientFor(config) {
    const key = JSON.stringify([config.host, config.port, config.username, config.password]);
    if (key !== this.clientKey) {
      this.client = this.createClient(config);
      this.clientKey = key;
      this.lastRead = 0;
    }
    return this.client;
  }

  /** Read the object list of the web server. Throws when unreachable. */
  async discover(config) {
    const found = await this.clientFor(config).listObjects();
    this.objects = new Map();
    for (const object of found) {
      const match = kindOfVimarType(object.type);
      if (match) {
        this.objects.set(object.id, { ...object, kindKey: match[0] });
      }
    }
    return [...this.objects.values()];
  }

  buildDiscoveredDevices(gladys) {
    return [...this.objects.values()].map((object) => {
      const ids = gladys.externalIds(object.kindKey, object.id);
      return {
        name: object.name,
        external_id: ids.device,
        // Gladys polls once a minute at most; the config interval is applied
        // by `poll`.
        poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
        features: KINDS[object.kindKey].features.map(({ suffix, ...feature }) => ({
          ...feature,
          external_id: ids.feature(suffix),
          keep_history: true,
        })),
      };
    });
  }

  /** The Vimar object behind a Gladys device external_id. */
  findObject(gladys, deviceExternalId) {
    return [...this.objects.values()].find(
      (object) => gladys.externalIds(object.kindKey, object.id).device === deviceExternalId,
    );
  }

  /**
   * Read every state, publish it, and (unless `silent`) fire `device_changed`
   * for each value that moved since the previous read. `silent` is for reads
   * a scene asked for: a scene must never fire an event as a consequence of
   * its own action.
   * Resolves the number of devices updated; throws when unreachable.
   */
  async refresh(gladys, config, { silent = false } = {}) {
    let states;
    try {
      states = await this.clientFor(config).readStates();
    } catch (err) {
      await this.setConnected(gladys, false);
      throw err;
    }
    await this.setConnected(gladys, true, silent);
    this.lastRead = Date.now();
    let updated = 0;
    for (const object of this.objects.values()) {
      const values = states.get(object.id);
      if (!values) {
        continue;
      }
      const ids = gladys.externalIds(object.kindKey, object.id);
      const next = KINDS[object.kindKey].read(values);
      const previous = this.known.get(object.id);
      for (const [suffix, value] of Object.entries(next)) {
        await gladys.publishState(ids.feature(suffix), value);
        if (!silent && previous && previous[suffix] !== value) {
          await gladys.publishSceneEvent(DEVICE_CHANGED_TRIGGER, {
            device: ids.device,
            device_name: object.name,
            value,
          });
        }
      }
      this.known.set(object.id, next);
      updated += 1;
    }
    return updated;
  }

  // Report the web server availability, once per change.
  async setConnected(gladys, connected, silent = false) {
    if (this.connected === connected) {
      return;
    }
    const wasKnown = this.connected !== null;
    this.connected = connected;
    await gladys.setConnectionStatus(
      connected,
      connected
        ? undefined
        : {
            en: 'The Vimar web server does not answer.',
            fr: 'Le serveur web Vimar ne répond pas.',
            de: 'Der Vimar-Webserver antwortet nicht.',
            es: 'El servidor web de Vimar no responde.',
          },
    );
    if (wasKnown && !silent) {
      await gladys.publishSceneEvent(
        connected ? CONNECTION_RESTORED_TRIGGER : CONNECTION_LOST_TRIGGER,
        {},
      );
    }
  }

  /**
   * `onPoll` dispatcher: one read serves every device, at the interval the
   * user chose. Resolves true when a read ran.
   */
  async poll(gladys, config) {
    if (!isConfigured(config)) {
      return false;
    }
    if (Date.now() - this.lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS) {
      return false;
    }
    await this.refresh(gladys, config);
    return true;
  }

  /** Run a Gladys command on a Vimar object, then publish the new value. */
  async command(gladys, config, device, feature, value) {
    const object = this.findObject(gladys, device.external_id);
    if (!object) {
      throw new Error(`Unknown device ${device.external_id}`);
    }
    const ids = gladys.externalIds(object.kindKey, object.id);
    const kind = KINDS[object.kindKey];
    const def = kind.features.find((f) => ids.feature(f.suffix) === feature.external_id);
    if (!def) {
      throw new Error(`Unknown feature ${feature.external_id}`);
    }
    const [statusName, vimarValue] = kind.write(def.suffix, value);
    await this.clientFor(config).setValue(object.id, statusName, vimarValue);
    if (def.has_feedback) {
      await gladys.publishState(feature.external_id, value);
      // Remember it: the next poll must not report our own command as a change.
      this.known.set(object.id, { ...this.known.get(object.id), [def.suffix]: value });
    }
  }
}
