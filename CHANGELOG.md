# Changelog

## [Unreleased]

## [0.4.1] - 2026-12-27

### Changed

- Support DSH 0.4.x beside 0.3.x: `engines.dsh` is `>=0.3.0-0 <0.5.0-0`, the cordis peer is `~4.2.0 || ~4.3.0`, and devDependencies type-check against cordis 4.3.0.

## [0.4.0] - 2026-12-22

### Changed

- The notifier settings now live in this package's own file `~/.dsh/dsh-maestro-notifier/settings.json` (domain `notifier`), with a first-load migration of only the `notifier` domain from the retired shared `~/.dsh/dsh-maestro-config/settings.json` (read-only; the old file is never written or deleted; an existing new file wins). The store is an ordinary source file (`src/host/store.ts`) instead of a vendored copy, keeps only the Telegram flat-key entries, and the vendored-store generator (`scripts/vendor-store.mjs`) is removed. Pinned by `tests/settings-migration.spec.ts` and `tests/independence.spec.ts`.
- The settings section heading reads `Maestro Notifier`, matching its tab label.

## [0.3.0] - 2026-12-18

### Breaking

- Support only DSH 0.3.x: `engines.dsh` is `>=0.3.0-0 <0.4.0-0`, the `@deepseek-ai/cordis` peer is `~4.2.0`, and `engines.node` is `^24.22.3 || >=26.13.1`. DevDependencies type-check against cordis 4.2.1. DSH 0.1.x and 0.2.x are no longer supported.

### Removed

- The review-notification toggle, its `policy.reviewNotifications` validation and the `policy` key on `saveConfig`. The GitLab review service it gated is retired and nothing read the value; a stale `policy` in the store still loads, and `saveConfig` now refuses `policy` as an unknown key.
- The vendored settings store no longer maps the review service's flat keys (re-vendored from dsh-maestro-core).

## [0.2.6] - 2026-11-29

### Changed

- The client platform follows DSH 0.2.3-alpha.3: `react` and `react-dom` are `^19.3.1` and `@types/react` and `@types/react-dom` are `~19.3`. The settings bundle is unchanged: `react` stays external and resolves from the host's module table, which now ships React 19.3.
- `tests/react-platform.spec.ts` pins the platform, so a downgrade fails the suite.

## [0.2.5] - 2026-11-26

### Added

- Plugin manager display metadata: `locale/en.json` with the row title and description, a 36x36 icon in the DSH artwork convention, and the manifest `icon` field, locale export and packaging entries the manager reads without activating the plugin. `tests/plugin-meta.spec.ts` pins the host reader's rules.

### Changed

- The package description reads with a colon instead of an em dash.

## [0.2.4] - 2026-10-10

### Fixed

- **Connection row injects webStartup.** DSH 0.2.1-alpha.x removed the webRuntime service; a connection entry still injecting it waits for a service that never mounts and dsh web never boots.

## [0.2.3] - 2026-10-07

### Fixed

- **RPC rows activate on DSH 0.2.x.** The bundle patch declares `webServer` on the `connection` entry, so rows that call `rpc.handle` no longer fail with `cannot get property "webServer" without inject` and their channels no longer answer 405.

## [0.2.2] - 2026-10-06

### Fixed

- **Phone layout.** Every settings field fills the row width, with or without a Save button (the button stays on the same row), and a row whose control is a single checkbox keeps its label left and a 44px tap target right on one line instead of a lone box under the label.

## [0.2.1] - 2026-10-06

### Fixed

- **Settings fields share one box.** The host's own `ConfigField` declaration plus a 44px touch floor; the token Save button beside its field is 44px tall to equal it.

All notable changes to this project are documented in this file. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2026-10-05

### Added

- Settings RPC on `/dsh-maestro-notifier` (`getConfig`, `saveConfig`): the package now owns
  the `notifier` settings domain and its validator, and never returns the bot token
  (the host answers `hasBotToken`) (#19).
- Settings tab (`settings.section` id `maestro-notifier`, order 33) for the Telegram target
  and the review-notification toggle, drawn in the Maestro house pattern with a DOM spec
  (#19, #21).

### Changed

- Embed the settings store at `src/host/vendor/store.ts` (generated from
  `dsh-maestro-core`, hash-sealed) instead of depending on `@ddtcorex/dsh-maestro-config-lib`;
  the settings file stays `~/.dsh/dsh-maestro-config/settings.json` (#19).

### Fixed

- Derive the browser loader id from the package manifest (#20).

## [0.1.2] - 2026-09-22

### Changed

- Declare package license, repository and Node engine range in the manifest (#14).
- Follow `@ddtcorex/dsh-maestro-config-lib` to `^0.3.0` — the previous pin
  could not reach the release that owns the shared settings store, so a
  registry install silently read the retired path (#15).

## [0.1.0] - 2026-08-28

Initial release of `@ddtcorex/dsh-maestro-notifier`, a provider-neutral notification
service for the DeepSeek Harness with Telegram as the first transport.

### Added

- **Pluggable `maestroNotifier` service** — `register(provider)`, `ids()`,
  `send(providerId, target, message)` with an in-memory provider registry. Unknown
  provider ids resolve to `{ sent: false, reason: 'unknown-provider' }` and the
  service never throws so an optional notifier cannot break its caller.
- **Telegram provider** — one-way bot `sendMessage` with `parse_mode: HTML` (bold,
  code, links), `protect_content`, `disable_web_page_preview`, and a 10 s abort
  timeout. Missing or blank credentials short-circuit to `not-configured` without
  touching the network and credentials are never logged.
- **Store-backed default target** — when a caller omits `target` for `telegram`,
  an optional `resolveTarget` hook reads `telegramBotToken` / `telegramChatId` from
  the shared settings store (`~/.dsh/maestro/settings.json` via
  `@ddtcorex/dsh-maestro-config-lib`). Explicit targets win; resolver failures
  degrade to `{ sent: false, reason: 'not-configured' }`.
- **Cordis row `maestro-notifier`** via `cordis.patch.yml` (`/dsh-maestro-notifier`,
  alias `maestro-notifier` in `dsh-maestro-meta`) that provides `maestroNotifier`
  with Telegram pre-registered. Consumers depend structurally via `augment.d.ts`
  (`inject: ['maestroNotifier']`) without a compile-time dependency.

[0.1.0]: https://github.com/ddtcorex/dsh-maestro-notifier/releases/tag/v0.1.0
