# @ddtcorex/dsh-maestro-notifier

Pluggable notifier service for the [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness):
a tiny in-memory provider registry with Telegram as the first transport. Delivery is
**never-throw** — callers can notify without error handling; unknown providers and missing
targets resolve to `{ sent: false, reason }`.

Part of the Maestro Harness suite (`dsh-maestro-*`). Cordis patch row id: `maestro-notifier`
(`cordis.patch.yml`). It has a host half (service, Telegram provider, settings RPC) and a
client half (a Settings tab).

## What it provides

- **`maestroNotifier` service**: `register(provider)`, `ids()`,
  `send(providerId, target?, message)` dispatching to the registered provider.
- **Telegram provider** (one-way bot messages; `protect_content`, no link preview, 10 s
  timeout; credentials never logged).
- **Transport only** — message copy belongs to the consuming plugin; this package never
  authors domain text. Consumers depend on it structurally (a local type augmentation), never at
  compile time.
- **Default-target resolution**: when a caller omits the target, an optional `resolveTarget`
  hook reads `domains.notifier.telegram.{botToken,chatId}` from this package's own settings
  store (`~/.dsh/dsh-maestro-notifier/settings.json`, `src/host/store.ts`). On first load,
  when that file is absent, the `notifier` domain is migrated from the retired shared
  `~/.dsh/dsh-maestro-config/settings.json` (read-only; the old file is never written or
  deleted; an existing new file always wins). Explicit targets win; any resolver failure
  degrades to `{ sent: false, reason: 'not-configured' }`.

```ts
const notifier = ctx.get('maestroNotifier')
await notifier.send('telegram', undefined, { text: 'build finished' }) // target resolved from the store
```

- **Settings RPC and tab**: the package owns the `notifier` settings domain (its own
  validator in `src/host/validators.ts`) and serves `getConfig` / `saveConfig` on
  `/dsh-maestro-notifier`. The bot token is write-only: the host answers `hasBotToken`,
  never the value. A Settings tab (`settings.section` id `maestro-notifier`, order 33)
  edits the Telegram target.

## Requirements

- Node.js `^24.22.3 || >=26.13.1` and pnpm 11+.
- DSH 0.3.x and 0.4.x: `engines.dsh` is `>=0.3.0-0 <0.5.0-0`, and the cordis peer is `~4.2.0 || ~4.3.0`.

## Install

```sh
dsh plugin --profile web add @ddtcorex/dsh-maestro-notifier
```

The package ships its own `cordis.patch.yml`, applied automatically. It includes a
`connection` entry that declares `webServer` so `rpc.handle` can register its channel.
Do not copy it into the profile patch, and do not add the rows by hand (duplicate ids
crash the loader). Restart `dsh web` after install.

To get an exact release instead of whatever the package manager resolves, pin it:
`dsh plugin --profile web add @ddtcorex/dsh-maestro-notifier@<version>`.

Installed with `link:` from a checkout? After every `git pull`, run `pnpm install && pnpm build`
(`lib/` is gitignored) and restart `dsh web`.


## Development

```sh
pnpm install
pnpm verify   # tsc --noEmit (host + client)
pnpm test     # vitest run
pnpm build    # tsc host + client, then the client bundle -> lib/
```

## License

MIT
