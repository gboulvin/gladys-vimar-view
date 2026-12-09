# Vimar View

Control your local Vimar By-me / VIEW home automation from Gladys.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Vimar View** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab and fill in the **address** (IP or name) and the **HTTPS port** of your Vimar web server, then the **user name** and **password** of an account on it. The integration talks to the web server on your home network only: nothing goes through the cloud. The web server uses a self-signed certificate, which the integration accepts for this address only. Click **Test the connection and find devices**.

## Usage

Lights, dimmers, plugs and shutters found on the installation show up in the Discovery tab of Gladys: add them, then use them on dashboards and in scenes. States are read at the interval you choose (one minute minimum), so a change made on a wall switch appears within that delay. Shutters have no position feedback: Gladys sends open, close or stop.

## Scenes and dashboards

**Triggers**: _Device state changed_ (filter by device; variables: device name, new value), _Vimar web server lost_ and _Vimar web server back_.

**Actions**: _Turn a device on or off_, _Move a shutter_ (open, close, stop), _Refresh Vimar states_ (output: number of devices updated).

**Widget**: _Vimar status_ shows the web server connection, the number of devices and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-vimar-view/issues). Other Vimar objects (thermostats, scenarios...) are not supported yet.
