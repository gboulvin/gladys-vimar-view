# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-09

### Added

- Vimar View integration: lights, dimmers, plugs and shutters of a Vimar By-me / VIEW installation, read and controlled locally through its web server (address, port, credentials, refresh interval in the configuration).
- Scene triggers: device state changed, Vimar web server lost, Vimar web server back.
- Scene actions: turn a device on or off, move a shutter, refresh Vimar states.
- Dashboard widget: Vimar status (connection, device count, refresh button).
- Documentation and manifest texts in English, French, German and Spanish; new cover image.

### Removed

- The template's demo devices, weather example, scene entries and widget.

### Changed

- `@gladysassistant/integration-sdk` checked: already at the latest version (0.16.1).

### Fixed

- Manifest: the `host` and `username` configuration fields use the `string` type, as the store requires (it rejected `text`).

[Unreleased]: https://github.com/gboulvin/gladys-vimar-view/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-vimar-view/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-vimar-view/releases/tag/v1.1.0
