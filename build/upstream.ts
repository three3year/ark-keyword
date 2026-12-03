// 比對索引與上游的資料版本。純函式,不連網;下載上游版號的是 build/checkUpstream.ts。
import type { Server } from '../src/core/types'

export interface VersionStatus {
  server: Server
  /** 索引裡的版號;索引沒有這個伺服器的資料時為 undefined。 */
  current: string | undefined
  upstream: string
  /** 版號字串和索引不同就算有新版(不比大小)。 */
  updated: boolean
}

/** 兩服各自比較索引版號與上游版號,彼此不比較。 */
export function compareVersions(current: Partial<Record<Server, string>>, upstream: Record<Server, string>): VersionStatus[] {
  return (['cn', 'tw'] as const).map((server) => ({
    server,
    current: current[server],
    upstream: upstream[server],
    updated: current[server] !== upstream[server],
  }))
}

const LABELS: Record<Server, string> = { cn: '陸服', tw: '台服' }

/**
 * 上游版本檢查的報告。lines 是印出的行(最後一行是結果);
 * githubOutput 是在 CI 裡附加到 $GITHUB_OUTPUT 的內容:是否有新版與兩服的上游版號。
 */
export function upstreamReport(statuses: VersionStatus[]): { lines: string[]; githubOutput: string } {
  const lines = statuses.map(
    (s) => `${LABELS[s.server]}:索引 ${s.current ?? '(無)'},上游 ${s.upstream},${s.updated ? '有新版' : '已是最新'}`,
  )
  const updated = statuses.filter((s) => s.updated).map((s) => LABELS[s.server])
  lines.push(updated.length > 0 ? `結果:有新版(${updated.join('、')})` : '結果:已是最新')
  const githubOutput = [`updated=${updated.length > 0}`, ...statuses.map((s) => `${s.server}=${s.upstream}`)]
    .map((line) => `${line}\n`)
    .join('')
  return { lines, githubOutput }
}
