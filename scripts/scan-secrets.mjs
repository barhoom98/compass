// فحص قبل كل commit: ممنوع أي مفتاح أو بيانات شخصية تدخل المستودع.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' })
  .split('\n').filter(Boolean).filter((f) => !f.startsWith('node_modules/') && !/\.(png|jpe?g|woff2?|ico)$/.test(f) && f !== 'package-lock.json')

const rules = [
  [/sk-ant-[A-Za-z0-9_-]{8,}/, 'مفتاح Anthropic'],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, 'إيميل'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'مفتاح خاص'],
  [/\b(ghp|gho|github_pat)_[A-Za-z0-9_]{20,}/, 'توكن GitHub'],
]
// استثناءات معروفة وآمنة (أمثلة توثيقية فقط)
const allow = [/noreply@anthropic\.com/, /sk-ant-test-/, /sk-ant-…/]

let bad = 0
for (const f of files) {
  if (/(^|\/)\.env(\.|$)/.test(f)) { console.error(`✗ ${f}: ملف .env ممنوع`); bad++; continue }
  let text
  try { text = readFileSync(f, 'utf8') } catch { continue }
  text.split('\n').forEach((line, i) => {
    for (const [re, label] of rules) {
      const m = line.match(re)
      if (m && !allow.some((a) => a.test(m[0]) || a.test(line))) { console.error(`✗ ${f}:${i + 1}: ${label}`); bad++ }
    }
  })
}
if (bad) { console.error(`\nلقيت ${bad} مشكلة. ما رح يصير commit.`); process.exit(1) }
console.log(`✓ فحصت ${files.length} ملف: ما في مفاتيح ولا بيانات شخصية.`)
