# 01 — 下載自動重試

**What to build:** 上游版本檢查、原始資料下載、圖片下載遇到限流(429)、伺服器錯誤(5xx)或網路錯誤時,自動等一下再試,每次重試印一行(狀態、等待秒數、網址);重試用完才失敗。其他狀態原樣交回呼叫者:圖片的 404 照舊當作找不到原圖,403 立刻失敗。做法同 ark-map 的 `politeFetch`,但不重試 403、沒有 API 額度判斷。規格見 `.scratch/auto-update/spec.md` 的「退避重試」。

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] 一個共用的 fetch 函式,取代上游版本檢查、原始資料下載、圖片下載三處的 `fetch`;呼叫端的行為(404 的處理、錯誤訊息)不變
- [ ] 重試 429、5xx、網路錯誤,最多試 7 次;有大於 0 的 `Retry-After` 就等它指定的秒數,否則第 n 次失敗後等 min(60 秒, 2^n 秒)再乘 0.5–1.5 的隨機倍數
- [ ] 不搬同時下載數限制(圖片已限 8 張同時)
- [ ] Vitest(替換全域 `fetch`、假計時器):429 之後成功、5xx 用完 7 次後回傳最後的回應、遵守 `Retry-After`、網路錯誤會重試且用完後拋出、404 與 403 不重試
- [ ] `npm test`、`npm run typecheck` 通過;`npm run build-index` 線上跑一次成功
