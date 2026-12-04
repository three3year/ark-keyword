import { afterEach, beforeEach, describe, expect, test, vi, type MockInstance } from 'vitest'
import { politeFetch as politeFetchWithJitter, randomJitter } from '../build/politeFetch'

const URL = 'https://example.test/a.json'

const politeFetch = (url: string) => politeFetchWithJitter(url, () => 1)

function respond(status: number, headers: Record<string, string> = {}): Response {
  return new Response(status === 204 ? null : `body ${status}`, { status, headers })
}

function stubFetch(...results: (number | Response | Error)[]) {
  const fn = vi.fn(async () => {
    const next = results.shift()
    if (next === undefined) throw new Error('fetch 被呼叫太多次')
    if (next instanceof Error) throw next
    return typeof next === 'number' ? respond(next) : next
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

let warn: MockInstance<typeof console.warn>

beforeEach(() => {
  vi.useFakeTimers()
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('下載自動重試', () => {
  test('429 之後成功:等 2 秒重試,印一行', async () => {
    const fetch = stubFetch(429, 200)
    const pending = politeFetch(URL)
    await vi.advanceTimersByTimeAsync(1999)
    expect(fetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    const res = await pending
    expect(res.status).toBe(200)
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn.mock.calls[0][0]).toBe(`[下載] 429,2 秒後重試:${URL}`)
  })

  test('5xx 用完 7 次後回傳最後的回應,等待時間加倍、上限 60 秒', async () => {
    const last = respond(503)
    const fetch = stubFetch(500, 502, 503, 500, 504, 500, last)
    const pending = politeFetch(URL)
    await vi.runAllTimersAsync()
    expect(await pending).toBe(last)
    expect(fetch).toHaveBeenCalledTimes(7)
    expect(warn.mock.calls.map((c) => c[0])).toEqual(
      [
        [500, 2],
        [502, 4],
        [503, 8],
        [500, 16],
        [504, 32],
        [500, 60],
      ].map(([status, s]) => `[下載] ${status},${s} 秒後重試:${URL}`),
    )
  })

  test('等待時間乘上抖動倍數', async () => {
    stubFetch(500, 200)
    const pending = politeFetchWithJitter(URL, () => 0.5)
    await vi.advanceTimersByTimeAsync(1000)
    expect((await pending).status).toBe(200)
    expect(warn.mock.calls[0][0]).toBe(`[下載] 500,1 秒後重試:${URL}`)
  })

  test('遵守大於 0 的 Retry-After', async () => {
    const fetch = stubFetch(respond(429, { 'Retry-After': '30' }), 200)
    const pending = politeFetch(URL)
    await vi.advanceTimersByTimeAsync(29_999)
    expect(fetch).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect((await pending).status).toBe(200)
    expect(warn.mock.calls[0][0]).toBe(`[下載] 429,30 秒後重試:${URL}`)
  })

  test('Retry-After 為 0 時改用退避時間', async () => {
    stubFetch(respond(503, { 'Retry-After': '0' }), 200)
    const pending = politeFetch(URL)
    await vi.advanceTimersByTimeAsync(2000)
    expect((await pending).status).toBe(200)
    expect(warn.mock.calls[0][0]).toBe(`[下載] 503,2 秒後重試:${URL}`)
  })

  test('網路錯誤會重試', async () => {
    stubFetch(new TypeError('fetch failed'), 200)
    const pending = politeFetch(URL)
    await vi.advanceTimersByTimeAsync(2000)
    expect((await pending).status).toBe(200)
    expect(warn.mock.calls[0][0]).toBe(`[下載] 網路錯誤,2 秒後重試:${URL}`)
  })

  test('網路錯誤用完 7 次後拋出最後的錯誤', async () => {
    const last = new TypeError('最後一次')
    const fetch = stubFetch(...Array.from({ length: 6 }, () => new TypeError('fetch failed')), last)
    const pending = politeFetch(URL)
    const settled = expect(pending).rejects.toBe(last)
    await vi.runAllTimersAsync()
    await settled
    expect(fetch).toHaveBeenCalledTimes(7)
    expect(warn).toHaveBeenCalledTimes(6)
  })

  test.each([404, 403])('%i 不重試,原樣回傳', async (status) => {
    const fetch = stubFetch(status)
    const res = await politeFetch(URL)
    expect(res.status).toBe(status)
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(warn).not.toHaveBeenCalled()
  })
})

describe('預設的抖動倍數', () => {
  test('在 0.5–1.5 之間', () => {
    for (let i = 0; i < 100; i++) {
      const jitter = randomJitter()
      expect(jitter).toBeGreaterThanOrEqual(0.5)
      expect(jitter).toBeLessThan(1.5)
    }
  })
})
