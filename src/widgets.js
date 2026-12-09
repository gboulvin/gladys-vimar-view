// -----------------------------------------------------------------------------
// Dashboard widget (declared in the manifest `widgets`): the connection to the
// Vimar web server, the number of devices, and a refresh button. Contents are
// declarative (no HTML): validate them with `validateWidgetContent` in tests.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';

const logger = createLogger({ name: 'widgets' });

export const VIMAR_STATUS_WIDGET = 'vimar_status';
const ACTIONS = { REFRESH: 'refresh' };

const CONNECTION = {
  connected: {
    value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
    color: WIDGET_COLORS.SUCCESS,
  },
  disconnected: {
    value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
    color: WIDGET_COLORS.DANGER,
  },
  unknown: {
    value: {
      en: 'Not configured',
      fr: 'Non configuré',
      de: 'Nicht konfiguriert',
      es: 'Sin configurar',
    },
    color: WIDGET_COLORS.NEUTRAL,
  },
};

export const WIDGETS = {
  [VIMAR_STATUS_WIDGET]: {
    async get(gladys, { config, hub }) {
      logger.debug(`onWidgetGet <- ${VIMAR_STATUS_WIDGET}`);
      const state = !isConfigured(config)
        ? 'unknown'
        : hub.connected === false
          ? 'disconnected'
          : 'connected';
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'status',
            items: [
              {
                label: { en: 'Web server', fr: 'Serveur web', de: 'Webserver', es: 'Servidor web' },
                icon: 'wifi',
                ...CONNECTION[state],
              },
              {
                label: { en: 'Devices', fr: 'Appareils', de: 'Geräte', es: 'Dispositivos' },
                icon: 'cpu',
                value: String(hub.objects.size),
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Refresh states',
              fr: 'Rafraîchir les états',
              de: 'Status aktualisieren',
              es: 'Actualizar estados',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config, hub }) {
      logger.info(`onWidgetAction <- ${VIMAR_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const count = await hub.refresh(gladys, config, { silent: true });
      return {
        en: `${count} devices refreshed.`,
        fr: `${count} appareils rafraîchis.`,
        de: `${count} Geräte aktualisiert.`,
        es: `${count} dispositivos actualizados.`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
