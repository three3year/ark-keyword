// 建置時下載上游資料與圖片共用的 fetch:遇到限流就等一下再試。

const MAX_ATTEMPTS = 7

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function retryable(status: number): boolean {
  return status === 429 || status >= 500
}

/**
 * GET;遇到限流(429)、伺服器錯誤(5xx)或網路錯誤時自動等待後重試,最多試 7 次。
 * 用完次數時回傳最後的回應,或拋出最後的網路錯誤;其他狀態原樣回傳。
 */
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
