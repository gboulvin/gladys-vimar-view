// -----------------------------------------------------------------------------
// The kinds of Vimar objects the integration exposes, and how each one maps to
// Gladys features. A kind says: which Vimar OBJECT_TYPEs it covers, which
// features it publishes, how to read a feature value from the Vimar status
// values, and how to turn a Gladys command into a Vimar one.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

// Names of the Vimar statuses.
export const STATUS = { ON_OFF: 'On/Off', DIMMER: 'Dimmer', SHUTTER: 'Up/Down' };

// Vimar shutter command values, and the Gladys shutter state values.
const VIMAR_SHUTTER = { STOP: 0, UP: 1, DOWN: 2 };
const GLADYS_SHUTTER = { CLOSE: 0, OPEN: 1, STOP: -1 };

export const FEATURE = { ON_OFF: 'on-off', BRIGHTNESS: 'brightness', SHUTTER: 'shutter' };

const onOffFeature = (category, type) => ({
  suffix: FEATURE.ON_OFF,
  name: 'On/Off',
  category,
  type,
  min: 0,
  max: 1,
  read_only: false,
  has_feedback: true,
});

const readOnOff = (values) =>
  values[STATUS.ON_OFF] === undefined ? {} : { [FEATURE.ON_OFF]: values[STATUS.ON_OFF] ? 1 : 0 };

export const KINDS = {
  light: {
    vimarTypes: ['CH_Main_Automation'],
    features: [onOffFeature(DEVICE_FEATURE_CATEGORIES.LIGHT, DEVICE_FEATURE_TYPES.LIGHT.BINARY)],
    read: readOnOff,
    write: (suffix, value) => [STATUS.ON_OFF, value ? 1 : 0],
  },
  dimmer: {
    vimarTypes: ['CH_Dimmer_Automation'],
    features: [
      onOffFeature(DEVICE_FEATURE_CATEGORIES.LIGHT, DEVICE_FEATURE_TYPES.LIGHT.BINARY),
      {
        suffix: FEATURE.BRIGHTNESS,
        name: 'Brightness',
        category: DEVICE_FEATURE_CATEGORIES.LIGHT,
        type: DEVICE_FEATURE_TYPES.LIGHT.BRIGHTNESS,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: false,
        has_feedback: true,
      },
    ],
    read: (values) => ({
      ...readOnOff(values),
      ...(values[STATUS.DIMMER] === undefined
        ? {}
        : { [FEATURE.BRIGHTNESS]: values[STATUS.DIMMER] }),
    }),
    write: (suffix, value) =>
      suffix === FEATURE.BRIGHTNESS
        ? [STATUS.DIMMER, Math.max(0, Math.min(100, Math.round(value)))]
        : [STATUS.ON_OFF, value ? 1 : 0],
  },
  plug: {
    vimarTypes: ['CH_Outlet'],
    features: [onOffFeature(DEVICE_FEATURE_CATEGORIES.SWITCH, DEVICE_FEATURE_TYPES.SWITCH.BINARY)],
    read: readOnOff,
    write: (suffix, value) => [STATUS.ON_OFF, value ? 1 : 0],
  },
  shutter: {
    vimarTypes: ['CH_Shutter_Automation', 'CH_ShutterWithoutPosition_Automation'],
    features: [
      {
        suffix: FEATURE.SHUTTER,
        name: 'Shutter',
        category: DEVICE_FEATURE_CATEGORIES.SHUTTER,
        type: DEVICE_FEATURE_TYPES.SHUTTER.STATE,
        min: -1,
        max: 1,
        read_only: false,
        has_feedback: false,
      },
    ],
    // A shutter reports its movement, not a position: nothing to read back.
    read: () => ({}),
    write: (suffix, value) => [
      STATUS.SHUTTER,
      {
        [GLADYS_SHUTTER.OPEN]: VIMAR_SHUTTER.UP,
        [GLADYS_SHUTTER.CLOSE]: VIMAR_SHUTTER.DOWN,
        [GLADYS_SHUTTER.STOP]: VIMAR_SHUTTER.STOP,
      }[value] ?? VIMAR_SHUTTER.STOP,
    ],
  },
};

/** The [kindKey, kind] covering a Vimar OBJECT_TYPE, or undefined. */
export function kindOfVimarType(vimarType) {
  return Object.entries(KINDS).find(([, kind]) => kind.vimarTypes.includes(vimarType));
}
