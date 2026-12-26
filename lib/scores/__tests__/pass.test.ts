import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHmac } from 'crypto'
import { issueScorePass, readScorePass, scorePassCookie, SCORE_PASS_COOKIE, ScorePassSecretError } from '../pass'

/** The 30-day score pass (#102): what a tampered, expired or unsigned cookie gets. */

const SECRET = 'a-test-secret-that-is-at-least-32-characters'
const NOW = new Date('2026-12-26T15:00:00Z')
const DAY = 86_400_000
const viewer = {
  name: 'Ana Gutiérrez',
  email: 'ana@school.example',
  school: 'Rock Canyon HS',
  role: 'band_director' as const,
  browserId: '0b0e7c1e-6f53-4c0e-9d0f-2f3f4d9b8a11',
}
const at = (ms: number) => new Date(NOW.getTime() + ms)

afterEach(() => vi.unstubAllEnvs())

describe('score pass', () => {
  it('reads back who it was issued to', () => {
    expect(readScorePass(issueScorePass(viewer, NOW, SECRET), NOW, SECRET)).toEqual(viewer)
  })

  it('is good for 30 days and not a second more, whatever the cookie says', () => {
    const pass = issueScorePass(viewer, NOW, SECRET)
    expect(readScorePass(pass, at(30 * DAY - 1000), SECRET)).toEqual(viewer)
    expect(readScorePass(pass, at(30 * DAY), SECRET)).toBeNull()
  })

  it('rejects a changed payload, a changed signature and another secret', () => {
    const pass = issueScorePass(viewer, NOW, SECRET)
    const [payload, signature] = pass.split('.')
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString())
    const forge = (change: object) => `${Buffer.from(JSON.stringify({ ...decoded, ...change })).toString('base64url')}.${signature}`
    expect(readScorePass(forge({ email: 'other@school.example' }), NOW, SECRET)).toBeNull()
    expect(readScorePass(forge({ exp: decoded.exp + 999_999 }), NOW, SECRET)).toBeNull()
    const flipped = `${signature[0] === 'A' ? 'B' : 'A'}${signature.slice(1)}`
    expect(readScorePass(`${payload}.${flipped}`, NOW, SECRET)).toBeNull()
    expect(readScorePass(pass, NOW, `${SECRET}-other`)).toBeNull()
  })

  it('rejects anything that is not a pass', () => {
    const signed = (text: string) => {
      const payload = Buffer.from(text).toString('base64url')
      return `${payload}.${createHmac('sha256', SECRET).update(`score-pass.${payload}`).digest('base64url')}`
    }
    for (const value of [undefined, '', '.', 'a.b', 'a.b.c', 'é.é', signed('not json'), signed('null'), signed('{}')]) {
      expect(readScorePass(value, NOW, SECRET)).toBeNull()
    }
  })

  it('fails closed in production without a usable secret', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const pass = issueScorePass(viewer, NOW, SECRET)
    for (const missing of [null, 'too-short']) {
      expect(() => issueScorePass(viewer, NOW, missing)).toThrow(ScorePassSecretError)
      expect(readScorePass(pass, NOW, missing)).toBeNull()
    }
  })

  it('is set as an httpOnly, Secure, SameSite=Lax cookie for 30 days', () => {
    vi.stubEnv('NODE_ENV', 'production')
    expect(scorePassCookie('value')).toEqual({
      name: SCORE_PASS_COOKIE,
      value: 'value',
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 2_592_000,
    })
  })
})
