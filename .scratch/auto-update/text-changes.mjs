// 比對兩個 commit 的幹員檔:同一位置(幹員/條目/階段/伺服器)的敘述文字有變的,列出並分類。
// 用法(repo 根目錄):node .scratch/auto-update/text-changes.mjs <舊 commit> <新 commit>
import { execFileSync } from 'node:child_process'

const git = (...args) => execFileSync('git', args, { maxBuffer: 1e9 }).toString()

function load(commit) {
  const files = git('ls-tree', '--name-only', commit, 'public/data/operators/').trim().split('\n')
  const texts = new Map()
  for (const file of files) {
    const op = JSON.parse(git('show', `${commit}:${file}`))
    const walk = (x, path) => {
      if (Array.isArray(x)) x.forEach((y, i) => walk(y, `${path}/${y?.kind ?? ''}${y?.module ?? ''}${y?.id ?? ''}#${i}`))
      else if (x && typeof x === 'object') {
        if (Array.isArray(x.runs)) texts.set(path, { text: x.runs.map((r) => r.t).join(''), hits: x.hits ?? {} })
        else for (const k of Object.keys(x)) walk(x[k], `${path}.${k}`)
      }
    }
    walk(op, op.id)
  }
  return texts
}

const [oldCommit, newCommit] = process.argv.slice(2)
const before = load(oldCommit)
const after = load(newCommit)
const digitsOut = (s) => s.replace(/[0-9.]+/g, '#')
let numbersOnly = 0
let other = 0
let withKeywords = 0
for (const [path, now] of after) {
  const old = before.get(path)
  if (!old || old.text === now.text) continue
  const hasKeywords = Object.keys(now.hits).length > 0
  if (hasKeywords) withKeywords++
  if (digitsOut(old.text) === digitsOut(now.text)) numbersOnly++
  else other++
  console.log(`${path}${hasKeywords ? ' [有關鍵字]' : ''}\n  - ${old.text}\n  + ${now.text}`)
}
console.log(`\n共 ${numbersOnly + other} 段文字變動:只改數字 ${numbersOnly}、其他 ${other};含關鍵字的 ${withKeywords}`)
