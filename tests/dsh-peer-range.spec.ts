import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Guards the cordis peer and DSH 0.3.x and 0.4.x engine contract.
 *
 * Cordis is a runtime peer, not a `@deepseek-ai/dsh*` package, so the host's
 * profile row gate never reads it. `engines.dsh` is the second gate the peer
 * check never sees. The check is structural and dependency-free: `semver` is
 * not a dependency here, and hand-rolling a comparator is how a guard starts
 * lying.
 */
const here = dirname(fileURLToPath(import.meta.url))
const manifest = JSON.parse(readFileSync(resolve(here, '../package.json'), 'utf8')) as {
  peerDependencies?: Record<string, string>
  engines?: Record<string, string>
}

/** The cordis builds the hosts bundle. */
const CORDIS_PEER_RANGE = '~4.2.0 || ~4.3.0'
const DSH_PEER_RANGE = '>=0.3.0-0 <0.5.0-0'
const NODE_ENGINE = '^24.22.3 || >=26.13.1'

describe('cordis peer range', () => {
  it('declares the peer (sanity: the guard would be vacuous otherwise)', () => {
    expect(manifest.peerDependencies?.['@deepseek-ai/cordis']).toBeDefined()
  })

  it('declares the cordis builds the hosts ship', () => {
    expect(manifest.peerDependencies?.['@deepseek-ai/cordis']).toBe(CORDIS_PEER_RANGE)
  })
})

describe('DSH 0.3.x and 0.4.x engines', () => {
  it('declares the DSH 0.3.x and 0.4.x range', () => {
    expect(manifest.engines?.dsh).toBe(DSH_PEER_RANGE)
  })

  it('declares the Node engine floor', () => {
    expect(manifest.engines?.node).toBe(NODE_ENGINE)
  })
})
