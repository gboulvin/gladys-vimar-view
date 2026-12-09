import { normalizeConfig } from '../src/config.js';
import { Hub } from '../src/devices/index.js';

export const config = normalizeConfig({ host: '192.168.1.50', username: 'u', password: 'p' });

export const OBJECTS = [
  { id: '10', name: 'Living room light', type: 'CH_Main_Automation' },
  { id: '11', name: 'Desk dimmer', type: 'CH_Dimmer_Automation' },
  { id: '12', name: 'Coffee plug', type: 'CH_Outlet' },
  { id: '13', name: 'Bedroom shutter', type: 'CH_Shutter_Automation' },
  { id: '14', name: 'Thermostat', type: 'CH_HVAC_RiscaldamentoNoZonaNeutra' },
];

/** A fake Vimar client: states are mutable, commands are recorded. */
export function fakeClient() {
  const client = {
    states: new Map([
      ['10', { 'On/Off': 0 }],
      ['11', { 'On/Off': 1, Dimmer: 40 }],
      ['12', { 'On/Off': 0 }],
    ]),
    commands: [],
    down: false,
    async listObjects() {
      if (client.down) throw new Error('down');
      return OBJECTS;
    },
    async readStates() {
      if (client.down) throw new Error('down');
      return client.states;
    },
    async setValue(id, status, value) {
      client.commands.push([id, status, value]);
    },
  };
  return client;
}

export function makeHub(client = fakeClient()) {
  return { hub: new Hub({ createClient: () => client }), client };
}
