// 數目前幹員檔裡有台服文字的階段:沿用陸服判定(twSame)的、單獨判定的。
// 用法(repo 根目錄):node .scratch/auto-update/count-tw-same.mjs
import { readdirSync, readFileSync } from 'node:fs'

const dir = 'public/data/operators'
let same = 0
let own = 0
for (const file of readdirSync(dir)) {
  const walk = (x) => {
    if (Array.isArray(x)) x.forEach(walk)
    else if (x && typeof x === 'object') {
      if (x.cn?.runs && x.tw) x.twSame ? same++ : own++
      for (const k of Object.keys(x)) walk(x[k])
    }
  }
  walk(JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')))
}
console.log(`有台服文字的階段 ${same + own}:沿用陸服判定 ${same}、單獨判定 ${own}`)
