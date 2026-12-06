// اختبار شامل: يمرّ على الرحلة كاملة بسيناريو محدد ويتأكد من منطق التقرير المحلي.
// التشغيل: npm run build && npx vite preview --port 4173 & ثم NODE_PATH=$(npm root -g) npm run e2e
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const { chromium, devices } = createRequire(import.meta.url)('playwright')

const BASE = process.env.E2E_URL ?? 'http://localhost:4173/compass/'
const OUT = process.env.E2E_OUT ?? 'e2e/out'
mkdirSync(OUT, { recursive: true })
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m) }
const log = (...a) => console.log('✓', ...a)

// السيناريو: موظف دوام كامل بيدّعي +10 ساعات، والحقيقة 3 لـ 6. فكرة الخدمة أقوى وحدة.
const IDEAS = ['قناة يوتيوب عن البرمجة', 'خدمة تصميم مواقع', 'متجر قوالب', 'بودكاست']
const RATINGS = {
  'قناة يوتيوب عن البرمجة': { kind: 0, enjoy: 4, skill: 3, cost: 1, income: 3 },
  'خدمة تصميم مواقع': { kind: 1, enjoy: 4, skill: 5, cost: 0, income: 0 },
  'متجر قوالب': { kind: 2, enjoy: 3, skill: 4, cost: 1, income: 2 },
  'بودكاست': { kind: 0, enjoy: 2, skill: 2, cost: 2, income: 3 },
}
const CHOICES = [
  ['وضعك الشغلي', 'موظف دوام كامل'],
  ['كم ساعة فعلاً', 'أكثر من 10 ساعات'],
  ['الأسبوع الماضي بالضبط', 'من 3 لـ 6 ساعات'],
  ['أي وحدة بتختار', 'خدمة تصميم مواقع'],
  ['آخر 5 مشاريع', 'وحدة'],
  ['وين عادةً بتوقف', 'لما تجي فكرة جديدة أحلى'],
  ['حدا دفعلك', 'أيوا، أكثر من مرة'],
  ['إمتى بدك تشوف أول دخل', 'خلال شهر'],
]

const scaleBtns = (page) => page.locator('[role=radio][aria-label$=" من 5"]')
const h1Text = (page) => page.locator('main h1').first().textContent()

async function answerCurrent(page, seen) {
  await page.locator('main h1').first().waitFor()
  await page.waitForTimeout(80)
  const title = await h1Text(page)
  if (title.includes('خلصنا')) return 'done'
  seen.push(title)

  if (title.startsWith('قيّم فكرة')) {
    const idea = /«(.+)»/.exec(title)[1]
    const r = RATINGS[idea]
    const groups = page.locator('fieldset')
    const vals = [r.kind, r.enjoy - 1, r.skill - 1, r.cost, r.income]
    for (let g = 0; g < 5; g++) await groups.nth(g).getByRole('radio').nth(vals[g]).click()
    await page.getByRole('button', { name: 'التالي ←' }).click()
    return title
  }
  if (title.startsWith('اكتب الأفكار')) {
    await page.getByLabel('جوابك').fill(IDEAS.join('\n'))
    await page.getByRole('button', { name: 'التالي ←' }).click()
    return title
  }
  const rule = CHOICES.find(([k]) => title.includes(k))
  if (rule) { await page.getByRole('radio', { name: rule[1], exact: true }).click(); return title }
  if (await scaleBtns(page).count()) { await scaleBtns(page).nth(2).click(); return title }
  const cb = page.getByRole('checkbox')
  if (await cb.count()) { await cb.nth(0).click(); await page.getByRole('button', { name: 'التالي ←' }).click(); return title }
  await page.getByRole('radio').nth(0).click()
  return title
}

async function run(name, ctxOpts) {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ ...ctxOpts, locale: 'ar', reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const errors = [], external = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4173/')) external.push(r.url()) })
  const shot = (n, full = false) => page.screenshot({ path: `${OUT}/${name}-${n}.png`, fullPage: full })

  // مفتاح قديم من نسخة سابقة لازم ينمسح تلقائياً
  await page.goto(BASE)
  await page.evaluate(() => localStorage.setItem('ibda.v1.apiKey', 'sk-ant-old'))
  await page.reload()
  assert(await page.evaluate(() => localStorage.getItem('ibda.v1.apiKey')) === null, 'legacy key purged')
  assert((await page.locator('html').getAttribute('dir')) === 'rtl', 'dir=rtl')
  await page.getByRole('button', { name: /ابدأ ·/ }).waitFor()
  await shot('01-home')
  log(name, 'home, legacy key purged')

  await page.getByRole('button', { name: 'الإعدادات' }).click()
  await page.getByText('ما في أي اتصال بخدمة خارجية').waitFor()
  await shot('02-settings')
  log(name, 'settings (no key)')

  await page.goto(BASE + '#/quiz')
  const seen = []
  let resumed = false, backTested = false, ratingShot = false
  for (let guard = 0; guard < 90; guard++) {
    const title = await answerCurrent(page, seen)
    if (title === 'done') break
    if (title.startsWith('قيّم فكرة') && !ratingShot) {
      // التقطنا بعد التعبئة؟ لا — نرجع ونصوّر الشاشة معبّاة
      ratingShot = true
      await page.getByRole('button', { name: '→ رجوع' }).click()
      await page.waitForTimeout(150)
      await shot('04-rating', true)
      await page.getByRole('button', { name: 'التالي ←' }).click()
    }
    if (title.includes('الأسبوع الماضي بالضبط')) { await page.waitForTimeout(150); }
    if (seen.length === 2 && !backTested) {
      // تغيير جواب قديم بعد ما انسأل سؤال بعده → تنبيه
      backTested = true
      await page.waitForTimeout(350)
      await page.getByRole('button', { name: '→ رجوع' }).click()
      await page.waitForTimeout(150)
      await page.getByRole('button', { name: '→ رجوع' }).click()
      await page.waitForTimeout(150)
      assert((await h1Text(page)).includes('وضعك الشغلي'), 'back to first question')
      await page.getByRole('radio', { name: 'طالب أو بين شغلين' }).click()
      await page.getByRole('dialog').waitFor({ state: 'visible' })
      await shot('03-change-dialog')
      await page.getByRole('dialog').getByRole('button', { name: 'غيّر وكمّل' }).click()
      await page.waitForTimeout(300)
      let s = await page.evaluate(() => JSON.parse(localStorage.getItem('ibda.v1.session')))
      assert(s.steps.length <= 2, `truncated after change (${s.steps.length})`)
      // رجّعه للسيناريو
      await page.getByRole('button', { name: '→ رجوع' }).click()
      await page.waitForTimeout(150)
      await page.getByRole('radio', { name: 'موظف دوام كامل' }).click()
      await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 1500 }).then(() => page.getByRole('dialog').getByRole('button', { name: 'غيّر وكمّل' }).click()).catch(() => {})
      seen.length = 1
      log(name, 'change old answer → confirm → later questions removed')
    }
    if (seen.length === 15 && !resumed) {
      resumed = true
      const before = await h1Text(page)
      await page.reload(); await page.locator('main h1').first().waitFor()
      assert((await h1Text(page)) === before, 'resume after reload')
      log(name, 'resume after reload')
    }
    await page.waitForFunction((t) => document.querySelector('main h1')?.textContent !== t, title, { timeout: 4000 }).catch(() => {})
  }

  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('ibda.v1.session')))
  const ids = s.steps.map((x) => x.question.id)
  assert(s.status === 'done', 'session done')
  assert(ids.includes('t_probe'), 'reality-check question shown (full-time + 10h)')
  assert(ids.includes('r_blocker'), 'blocker follow-up shown (finished ≤ 1)')
  assert(IDEAS.every((_, i) => ids.includes(`rate_${i}`)), 'one rating screen per idea')
  assert(ids.includes('p_keep'), 'pick-one question shown (≥3 ideas)')
  assert(s.steps.filter((x) => x.question.source === 'ipip' && x.answer).length === 20, '20 IPIP answered')
  log(name, `adaptive follow-ups ok; ${s.steps.length} screens total`)
  await shot('05-done')

  await page.getByRole('button', { name: 'اعرض تقريري' }).click()
  await page.getByText('ابدأ بهذا', { exact: true }).nth(1).waitFor()
  const rep = await page.evaluate(() => JSON.parse(localStorage.getItem('ibda.v1.report')))
  assert(rep.model === 'local', 'local report')
  assert(rep.report.recommendation.start.includes('خدمة تصميم مواقع'), 'recommends the strongest idea: ' + rep.report.recommendation.start)
  assert(rep.report.ideas[0].name === 'خدمة تصميم مواقع', 'recommended idea first in table')
  const time = rep.report.capacity.components.find((c) => c.key === 'time')
  assert(time.evidence.includes('من 3 لـ 6 ساعات') && time.evidence.includes('أكثر من 10 ساعات'), 'time uses reality-checked hours with evidence')
  assert(rep.notes.some((n) => n.includes('الأسبوع الماضي الفعلي')), 'candid note about overestimated hours')
  assert(rep.report.recommendation.stop.some((x) => x.item === 'بودكاست') || rep.report.recommendation.postpone.some((x) => x.item === 'بودكاست'), 'weak idea postponed/stopped')
  await page.getByText('بصراحة', { exact: true }).waitFor()
  log(name, 'report logic: recommendation, evidence, candid notes')
  await shot('06-report-top')
  await shot('07-report-full', true)

  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'تصدير JSON' }).click()])
  const json = JSON.parse(Buffer.concat(await (await dl.createReadStream()).toArray()).toString())
  assert(json.session && json.report, 'export has data')
  log(name, 'JSON export')

  assert(external.length === 0, 'no external requests: ' + external.join(', '))
  assert(errors.length === 0, 'no console errors: ' + errors.join(' | '))
  log(name, 'zero external requests, no console errors')
  await browser.close()
}

try {
  await run('mobile', { ...devices['iPhone 14'] })
  await run('desktop', { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 })
  console.log('ALL PASSED')
} catch (e) { console.error(e.message.split('\n')[0]); process.exit(1) }
