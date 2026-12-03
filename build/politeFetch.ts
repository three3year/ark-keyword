const MAX_ATTEMPTS = 7

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function retryable(status: number): boolean {
  return status === 429 || status >= 500
}

export async function politeFetch(url: string): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    let res: Response | undefined
    try {
      res = await fetch(url)
      if (!retryable(res.status) || attempt === MAX_ATTEMPTS) return res
    } catch (err) {
      if (attempt === MAX_ATTEMPTS) throw err
    }
    const retryAfter = Number(res?.headers.get('retry-after'))
    const wait = retryAfter > 0 ? retryAfter * 1000 : Math.min(60_000, 1000 * 2 ** attempt) * (0.5 + Math.random())
    console.warn(`[下載] ${res?.status ?? '網路錯誤'},${Math.round(wait / 1000)} 秒後重試:${url}`)
    await sleep(wait)
  }
}
