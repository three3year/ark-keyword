const MAX_ATTEMPTS = 7

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function retryable(status: number): boolean {
  return status === 429 || status >= 500
}

/** 退避時間的倍數:0.5–1.5 之間隨機,讓同時失敗的請求錯開重試。 */
export function randomJitter(): number {
  return 0.5 + Math.random()
}

export async function politeFetch(url: string, jitter: () => number = randomJitter): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    let res: Response | undefined
    try {
      res = await fetch(url)
      if (!retryable(res.status) || attempt === MAX_ATTEMPTS) return res
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) throw err
    }
    const retryAfter = Number(res?.headers.get('retry-after'))
    const wait = retryAfter > 0 ? retryAfter * 1000 : Math.min(60_000, 1000 * 2 ** attempt) * jitter()
    console.warn(`[下載] ${res?.status ?? '網路錯誤'},${Math.round(wait / 1000)} 秒後重試:${url}`)
    await sleep(wait)
  }
}
