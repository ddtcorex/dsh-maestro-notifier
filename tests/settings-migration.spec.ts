import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtemp, rm, readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { load, get, set, resetForTests } from '../src/host/store.js'

let home: string
beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'notifier-migrate-'))
  resetForTests()
})
afterEach(async () => { await rm(home, { recursive: true, force: true }) })

const newPath = (root = home) => join(root, 'dsh-maestro-notifier', 'settings.json')
const oldPath = (root = home) => join(root, 'dsh-maestro-config', 'settings.json')
const absent = async (path: string) => {
  try { await access(path); return false } catch { return true }
}
const seedOld = async (doc: unknown, root = home) => {
  await mkdir(join(root, 'dsh-maestro-config'), { recursive: true })
  await writeFile(oldPath(root), JSON.stringify(doc), 'utf8')
}
const seedNew = async (doc: unknown, root = home) => {
  await mkdir(join(root, 'dsh-maestro-notifier'), { recursive: true })
  await writeFile(newPath(root), JSON.stringify(doc), 'utf8')
}

describe('notifier settings migration', () => {
  it('load returns the old notifier domain and never creates the new file', async () => {
    await seedOld({ version: 1, domains: { notifier: { telegram: { botToken: '123:abc', chatId: '-100' } } } })
    const doc = await load({ dshHome: home })
    expect(doc).toEqual({ version: 1, domains: { notifier: { telegram: { botToken: '123:abc', chatId: '-100' } } } })
    expect(await absent(newPath())).toBe(true)
  })

  it('set seeds the new file with the old notifier domain merged under the patch; old file byte-identical', async () => {
    await seedOld({ version: 1, domains: { notifier: { telegram: { botToken: '123:abc', chatId: '-100' } } } })
    const before = await readFile(oldPath(), 'utf8')
    await set('notifier', { telegram: { chatId: '-200' } }, { dshHome: home })
    const raw = JSON.parse(await readFile(newPath(), 'utf8'))
    expect(raw.domains.notifier).toEqual({ telegram: { botToken: '123:abc', chatId: '-200' } })
    expect(await readFile(oldPath(), 'utf8')).toBe(before)
  })

  it('copies only the notifier domain: supervisor and tunnel keys are not copied', async () => {
    await seedOld({
      version: 1,
      domains: {
        supervisor: { intervalMs: 7000 },
        tunnel: { hostname: 'tunnel.example.com' },
      },
    })
    expect(await load({ dshHome: home })).toEqual({ version: 1, domains: {} })
    expect(await get('notifier', { dshHome: home })).toBeUndefined()
    await set('notifier', { telegram: { chatId: '-1' } }, { dshHome: home })
    const raw = JSON.parse(await readFile(newPath(), 'utf8'))
    expect(raw.domains).toEqual({ notifier: { telegram: { chatId: '-1' } } })
  })

  it('missing or malformed old file starts empty without throwing', async () => {
    expect(await load({ dshHome: home })).toEqual({ version: 1, domains: {} })
    await mkdir(join(home, 'dsh-maestro-config'), { recursive: true })
    await writeFile(oldPath(), 'not json', 'utf8')
    await resetForTests()
    expect(await load({ dshHome: home })).toEqual({ version: 1, domains: {} })
    await expect(set('notifier', { telegram: { chatId: '-5' } }, { dshHome: home })).resolves.toBeUndefined()
    expect(JSON.parse(await readFile(newPath(), 'utf8')).domains.notifier).toEqual({ telegram: { chatId: '-5' } })
  })

  it('an existing new file always wins over the old file', async () => {
    await seedOld({ version: 1, domains: { notifier: { telegram: { chatId: '-old' } } } })
    await seedNew({ version: 1, domains: { notifier: { telegram: { chatId: '-new' } } } })
    expect(await get('notifier', { dshHome: home })).toEqual({ telegram: { chatId: '-new' } })
    await set('notifier', { telegram: { chatId: '-patched' } }, { dshHome: home })
    const raw = JSON.parse(await readFile(newPath(), 'utf8'))
    expect(raw.domains.notifier).toEqual({ telegram: { chatId: '-patched' } })
  })

  it('dshHome override resolves both files under that home', async () => {
    const other = await mkdtemp(join(tmpdir(), 'notifier-migrate-other-'))
    try {
      await seedOld({ version: 1, domains: { notifier: { telegram: { chatId: '-other' } } } }, other)
      expect(await get('notifier', { dshHome: home })).toBeUndefined()
      expect(await get('notifier', { dshHome: other })).toEqual({ telegram: { chatId: '-other' } })
      await set('notifier', { telegram: { botToken: '123:other' } }, { dshHome: other })
      expect(JSON.parse(await readFile(newPath(other), 'utf8')).domains.notifier).toEqual({
        telegram: { chatId: '-other', botToken: '123:other' },
      })
      expect(await absent(newPath(home))).toBe(true)
    } finally {
      await rm(other, { recursive: true, force: true })
    }
  })
})
