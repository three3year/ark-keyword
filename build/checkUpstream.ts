// 維護者在本機執行:比對陸服、台服上游的資料版本與目前索引(public/data/index.json)。
//   npm run check-upstream
// 只下載兩服含資料版號的 gamedata_const.json。最後一行是「結果:已是最新」或「結果:有新版(…)」。
// 在 GitHub Actions 裡另把結果(updated、cn、tw)附加到 $GITHUB_OUTPUT,供 workflow 判斷。
import { appendFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { RawGamedataConst } from './raw'
import { politeFetch } from './politeFetch'
import { compareVersions, upstreamReport } from './upstream'
import { DATA_SOURCES, rawBase } from '../src/core/sources'
import type { SearchIndex, Server } from '../src/core/types'

const INDEX = join(import.meta.dirname, '..', 'public', 'data', 'index.json')
const LABELS: Record<Server, string> = { cn: '陸服', tw: '台服' }

async function upstreamVersion(server: Server): Promise<string> {
  const url = `${rawBase(DATA_SOURCES[server])}/gamedata_const.json`
  const res = await politeFetch(url).catch((err: unknown) => {
    throw new Error(`${LABELS[server]}上游版號下載失敗:${url}`, { cause: err })
  })
  if (!res.ok) throw new Error(`${LABELS[server]}上游版號下載失敗 ${res.status}:${url}`)
  const version = ((await res.json()) as RawGamedataConst).dataVersion
  if (!version) throw new Error(`${LABELS[server]}上游資料沒有版號:${url}`)
  return version
}

async function main() {
  const index = JSON.parse(await readFile(INDEX, 'utf8')) as SearchIndex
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
