// 比對陸服、台服上游的資料版本與目前索引(public/data/index.json);維護者在本機或 CI 執行。
//   npm run check-upstream
// 只下載兩服含資料版號的 gamedata_const.json。最後一行是「結果:已是最新」或「結果:有新版(…)」。
import { appendFile, readFile } from 'node:fs/promises'
import type { RawGamedataConst } from './raw'
import { politeFetch } from './politeFetch'
import { INDEX_FILE } from './paths'
import { compareVersions, SERVER_LABELS, upstreamReport } from './upstream'
import { DATA_SOURCES, rawBase } from '../src/core/sources'
import type { SearchIndex, Server } from '../src/core/types'

async function upstreamVersion(server: Server): Promise<string> {
  const url = `${rawBase(DATA_SOURCES[server])}/gamedata_const.json`
  const res = await politeFetch(url).catch((err: unknown) => {
    throw new Error(`${SERVER_LABELS[server]}上游版號下載失敗:${url}`, { cause: err })
  })
  if (!res.ok) throw new Error(`${SERVER_LABELS[server]}上游版號下載失敗 ${res.status}:${url}`)
  const version = ((await res.json()) as RawGamedataConst).dataVersion
  if (!version) throw new Error(`${SERVER_LABELS[server]}上游資料沒有版號:${url}`)
  return version
}

async function main() {
  const index = JSON.parse(await readFile(INDEX_FILE, 'utf8')) as SearchIndex
  const [cn, tw] = await Promise.all([upstreamVersion('cn'), upstreamVersion('tw')])
  const statuses = compareVersions({ cn: index.versions.cn.version, tw: index.versions.tw?.version }, { cn, tw })
  const report = upstreamReport(statuses)
  for (const line of report.lines) console.log(line)
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, report.githubOutput)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
