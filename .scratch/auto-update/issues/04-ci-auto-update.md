# 04 — CI 每天自動更新

**What to build:** GitHub Actions 每天 04:00(台灣時間)檢查上游。沒有新版就結束;有新版就建置索引、跑全部測試,通過後由 github-actions[bot] commit 到 main(訊息 `data: 更新至陸服 X、台服 Y`)並部署,不需要維護者。失敗時不 commit、不部署,GitHub 寄失敗信,隔天自動再試。push 到 main 照舊建置與部署。規格見 `.scratch/auto-update/spec.md` 的「CI workflow」。

**Blocked by:** 01(下載自動重試)、03(文字改變時沿用複核判定)

**Status:** ready-for-agent

- [ ] 合併進現有的部署 workflow:觸發加上手動與排程 `0 20 * * *`(UTC);concurrency 改成排隊、不取消進行中的執行(同 ark-map)
- [ ] push 觸發:建置網站並部署的步驟照現狀
- [ ] 排程與 main 上的手動觸發:上游版本檢查在 CI 裡把結果(是否有新版、兩服上游版號)寫進 `$GITHUB_OUTPUT`,本機執行時的輸出不變。沒有新版就結束、不部署
- [ ] 有新版:`npm run build-index` → `npm test` → `npm run build` → 安裝 Playwright chromium → `npm run test:e2e`;全部通過才 commit `public/data`、`public/avatars`、`public/skill-icons`、`data/effect-overrides.json`,push 到 main,部署剛建置的網站
- [ ] main 以外的分支手動觸發:只建置網站,不檢查上游、不 commit、不部署;部署 job 只在 main 上跑(同 ark-map)
- [ ] 權限:建置 job `contents: write`;部署 job `pages: write`、`id-token: write`
- [ ] README「更新遊戲資料」一節:每天 04:00 自動檢查並上線新版;自動上線的資料沒有經過複核,之後用 `/update-data` 處理;本機改東西前先 `git pull`
- [ ] 驗證:push 後在 main 手動觸發一次,確認沒有新版時直接結束、不部署(有新版的路徑等下次上游更新時看第一次自動 commit)
