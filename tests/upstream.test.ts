import { describe, expect, test } from 'vitest'
import { compareVersions, upstreamReport } from '../build/upstream'

const upstream = { cn: '78.2.0', tw: '51.4.0' }

describe('比對上游版本', () => {
  test('兩服都沒變', () => {
    expect(compareVersions({ cn: '78.2.0', tw: '51.4.0' }, upstream)).toEqual([
      { server: 'cn', current: '78.2.0', upstream: '78.2.0', updated: false },
      { server: 'tw', current: '51.4.0', upstream: '51.4.0', updated: false },
    ])
  })

  test('只有陸服變', () => {
    const result = compareVersions({ cn: '78.1.3', tw: '51.4.0' }, upstream)
    expect(result.map((r) => [r.server, r.updated])).toEqual([
      ['cn', true],
      ['tw', false],
    ])
  })

  test('只有台服變', () => {
    const result = compareVersions({ cn: '78.2.0', tw: '51.3.9' }, upstream)
    expect(result.map((r) => [r.server, r.updated])).toEqual([
      ['cn', false],
      ['tw', true],
    ])
  })

  test('兩服都變', () => {
    const result = compareVersions({ cn: '78.1.3', tw: '51.3.9' }, upstream)
    expect(result.map((r) => [r.server, r.updated])).toEqual([
      ['cn', true],
      ['tw', true],
    ])
  })

  test('版號只要不同就算有新版,即使上游看起來比較舊', () => {
    const [cn] = compareVersions({ cn: '79.0.0', tw: '51.4.0' }, upstream)
    expect(cn.updated).toBe(true)
  })

  test('索引沒有台服資料時,台服算有新版', () => {
    expect(compareVersions({ cn: '78.2.0' }, upstream)).toEqual([
      { server: 'cn', current: '78.2.0', upstream: '78.2.0', updated: false },
      { server: 'tw', current: undefined, upstream: '51.4.0', updated: true },
    ])
  })
})

describe('上游版本檢查的報告', () => {
  test('本機印出的行:每服一行,最後一行是結果', () => {
    const statuses = compareVersions({ cn: '78.1.3', tw: '51.4.0' }, upstream)
    expect(upstreamReport(statuses).lines).toEqual([
      '陸服:索引 78.1.3,上游 78.2.0,有新版',
      '台服:索引 51.4.0,上游 51.4.0,已是最新',
      '結果:有新版(陸服)',
    ])
  })

  test('本機印出的行:索引沒有台服、兩服都沒變', () => {
    expect(upstreamReport(compareVersions({ cn: '78.2.0' }, upstream)).lines).toEqual([
      '陸服:索引 78.2.0,上游 78.2.0,已是最新',
      '台服:索引 (無),上游 51.4.0,有新版',
      '結果:有新版(台服)',
    ])
    expect(upstreamReport(compareVersions({ cn: '78.2.0', tw: '51.4.0' }, upstream)).lines.at(-1)).toBe('結果:已是最新')
  })

  test('寫進 $GITHUB_OUTPUT 的內容:有新版時 updated=true,附兩服上游版號', () => {
    expect(upstreamReport(compareVersions({ cn: '78.2.0', tw: '51.3.9' }, upstream)).githubOutput).toBe(
      'updated=true\ncn=78.2.0\ntw=51.4.0\n',
    )
  })

  test('寫進 $GITHUB_OUTPUT 的內容:兩服都沒變時 updated=false', () => {
    expect(upstreamReport(compareVersions({ cn: '78.2.0', tw: '51.4.0' }, upstream)).githubOutput).toBe(
      'updated=false\ncn=78.2.0\ntw=51.4.0\n',
    )
  })
})
