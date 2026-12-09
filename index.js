// -----------------------------------------------------------------------------
// Entry point: wires the SDK to the Vimar hub (src/devices/). No protocol
// logic here. Environment variables (GLADYS_HOST_API_URL,
// GLADYS_INTEGRATION_TOKEN, GLADYS_INTEGRATION_SELECTOR) are read by the SDK.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { Hub } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const hub = new Hub();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Read the installation and publish its devices (idempotent upsert).
async function discoverAndPublish() {
  if (!isConfigured(config)) {
    await gladys.setConnectionStatus(false, {
      en: 'Fill in the address and the credentials of the Vimar web server.',
      fr: "Renseignez l'adresse et les identifiants du serveur web Vimar.",
      de: 'Adresse und Zugangsdaten des Vimar-Webservers eintragen.',
      es: 'Indique la dirección y las credenciales del servidor web de Vimar.',
    });
    return 0;
  }
  const objects = await hub.discover(config);
  await gladys.publishDiscoveredDevices(hub.buildDiscoveredDevices(gladys));
  await hub.refresh(gladys, config, { silent: true });
  return objects.length;
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest');
  await discoverAndPublish();
});

gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await hub.command(gladys, config, device, feature, value);
});

gladys.onPoll(async () => {
  await hub.poll(gladys, config);
});

// Button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  const count = await discoverAndPublish();
  return {
    en: `Connected: ${count} devices found.`,
    fr: `Connecté : ${count} appareils trouvés.`,
    de: `Verbunden: ${count} Geräte gefunden.`,
    es: `Conectado: ${count} dispositivos encontrados.`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config, hub }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, hub }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config, hub }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated');
  config = normalizeConfig(newConfig);
  try {
    await discoverAndPublish();
  } catch (err) {
    logger.error('Discovery failed', err);
    await hub.setConnected(gladys, false);
  }
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await discoverAndPublish();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await hub.setConnected(gladys, false).catch(() => {});
  }
  refreshWidgets(gladys);
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Vimar View integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
