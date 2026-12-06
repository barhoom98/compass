// اختبار شامل للمرحلة 1: يمرّ على الرحلة كاملة ببيانات وهمية ويلتقط صور.
// التشغيل: npm run build && npx vite preview --port 4173 & ثم npm run e2e
import { createRequire } from 'node:module'
const { chromium, devices } = createRequire(import.meta.url)('playwright')
import { mkdirSync } from 'node:fs'

const BASE = process.env.E2E_URL ?? 'http://localhost:4173/ibda-bihatha/'
const OUT = process.env.E2E_OUT ?? 'e2e/out'
mkdirSync(OUT, { recursive: true })
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m) }
const log = (...a) => console.log('✓', ...a)

async function answerCurrent(page, { longText } = {}) {
  const h1 = page.locator('main h1').first()
  await h1.waitFor()
  await page.waitForTimeout(120) // خلّي البطاقة الجديدة تثبت بعد التقدّم التلقائي
  const title = await h1.textContent()
  if (title.includes('خلصنا')) return 'done'
  const scale = page.getByRole('radio', { name: /^[1-5] من 5$/ })
  if (await scale.count()) { await scale.nth(2).click({ timeout: 3000 }); return title }
  const text = page.getByLabel('جوابك')
  const cb = page.getByRole('checkbox')
  if (await cb.count()) {
    await cb.nth(0).click(); await cb.nth(1).click()
    await page.getByRole('button', { name: 'التالي ←' }).click(); return title
  }
  if (await text.count()) {
    await text.fill(longText ?? 'محتوى تعليمي عن البرمجة\nمتجر قوالب\nبودكاست'); await page.getByRole('button', { name: 'التالي ←' }).click(); return title
  }
  await page.getByRole('radio').nth(1).click(); return title
}

async function waitNewQuestion(page, prev) {
  await page.waitForFunction((p) => {
    const h = document.querySelector('main h1'); return h && h.textContent !== p
  }, prev, { timeout: 5000 })
}

async function run(name, ctxOpts) {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ ...ctxOpts, locale: 'ar', reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const shot = (n) => page.screenshot({ path: `${OUT}/${name}-${n}.png`, fullPage: n.includes('full') })

  await page.goto(BASE)
  assert((await page.locator('html').getAttribute('dir')) === 'rtl', 'dir=rtl')
  await page.getByRole('button', { name: /ابدأ ·/ }).waitFor()
  await shot('01-home')
  log(name, 'home')

  // الإعدادات: مفتاح وهمي ثم مسحه
  await page.getByRole('button', { name: 'الإعدادات' }).click()
  await page.getByLabel('المفتاح').fill('sk-ant-test-' + 'x'.repeat(30))
  await page.getByRole('button', { name: 'احفظ المفتاح' }).click()
  await page.getByText('محفوظ ✓').waitFor()
  await shot('02-settings')
  await page.getByRole('button', { name: 'امسح المفتاح' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'امسح' }).click()
  assert(await page.evaluate(() => localStorage.getItem('ibda.v1.apiKey')) === null, 'key cleared')
  log(name, 'settings: save + clear key')

  await page.goto(BASE + '#/quiz')
  // السؤال الأول: «غير هيك» بيفتح مربع نص
  await page.locator('main h1').first().waitFor()
  await page.getByRole('radio', { name: 'غير هيك، بكتب جوابي' }).click()
  await page.getByLabel('جوابك').fill('عندي شغلين جزئيين')
  await shot('03-question-other')
  let prev = await page.locator('main h1').first().textContent()
  await page.getByRole('button', { name: 'التالي ←' }).click()
  await waitNewQuestion(page, prev)
  log(name, 'other option')

  let count = 1, sawScale = false, sawMulti = false, resumed = false, backTested = false
  for (let guard = 0; guard < 80; guard++) {
    const h = await page.locator('main h1').first().textContent()
    if (h.includes('خلصنا')) break
    if (await page.getByRole('radio', { name: /^[1-5] من 5$/ }).count()) { if (!sawScale) await shot('05-scale'); sawScale = true }
    if (await page.getByRole('checkbox').count()) { if (!sawMulti) await shot('04-multi'); sawMulti = true }

    // استكمال بعد إعادة تحميل الصفحة
    if (count === 10 && !resumed) {
      await page.reload(); await page.locator('main h1').first().waitFor()
      assert((await page.locator('main h1').first().textContent()) === h, 'resume after reload')
      resumed = true; log(name, 'resume after reload at', count)
    }
    // رجوع وتغيير جواب قديم → تنبيه بالمسح
    if (count === 14 && !backTested) {
      backTested = true
      // ارجع لحد ما توصل لسؤال اختيار واحد تكيفي (مش عبارة شخصية)
      for (let i = 0; i < 12; i++) {
        await page.getByRole('button', { name: '→ رجوع' }).click()
        await page.waitForTimeout(150)
        const isScale = await page.getByRole('radio', { name: /^[1-5] من 5$/ }).count()
        const isSingle = await page.locator('[role=radiogroup] [role=radio][aria-checked=true]').count()
        if (!isScale && isSingle) break
      }
      const before = await page.locator('main h1').first().textContent()
      const other = page.locator('[role=radio][aria-checked=false]').first()
      await other.click()
      const dlg = page.getByRole('dialog')
      await dlg.waitFor({ state: 'visible', timeout: 2000 })
      await shot('06-change-dialog')
      const stepsBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('ibda.v1.session')).steps.length)
      await dlg.getByRole('button', { name: 'غيّر وكمّل' }).click()
      await page.waitForTimeout(700)
      const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem('ibda.v1.session')))
      assert(s2.steps.length < stepsBefore, 'later steps truncated')
      assert(Object.keys(s2.ipipMemory).length > 0, 'IPIP answers kept in memory')
      log(name, `change-answer dialog: ${stepsBefore} → ${s2.steps.length} steps, IPIP kept`)
      await page.waitForFunction((b) => document.querySelector('main h1')?.textContent !== b, before, { timeout: 5000 })
      continue
    }
    const title = await answerCurrent(page).catch(async (e) => { await shot('ERR'); console.log('h1=', h, 'count=', count); throw e })
    if (title === 'done') break
    count++
    await waitNewQuestion(page, title).catch(() => {})
  }
  assert(sawScale && sawMulti, 'saw scale & multi questions')
  await page.getByRole('button', { name: 'اعرض تقريري' }).waitFor()
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('ibda.v1.session')))
  const ipip = session.steps.filter((s) => s.question.source === 'ipip' && s.answer).length
  const total = session.steps.filter((s) => s.answer).length
  assert(ipip === 20, `all 20 IPIP answered (got ${ipip})`)
  log(name, `done: ${total} answers, IPIP ${ipip}/20`)
  await shot('07-done')

  await page.getByRole('button', { name: 'اعرض تقريري' }).click()
  await page.getByText('ابدأ بهذا', { exact: true }).nth(1).waitFor()
  await shot('08-report-top')
  await shot('09-report-full')
  const scores = await page.locator('text=/ \\/ 100/').count()
  assert(scores === 5, `5 trait scores shown (got ${scores})`)
  log(name, 'report rendered')

  // تصدير JSON
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'تصدير JSON' }).click()])
  const json = JSON.parse(await (await dl.createReadStream()).toArray().then((c) => Buffer.concat(c).toString()))
  assert(json.session && json.report && !JSON.stringify(json).includes('sk-ant'), 'export has data, no key')
  log(name, 'JSON export (no key inside)')

  // الرئيسية بعد الإنهاء + «ابدأ من جديد»
  await page.goto(BASE)
  await page.getByRole('button', { name: 'شوف تقريري' }).waitFor()
  assert(errors.length === 0, 'no console errors: ' + errors.join(' | '))
  log(name, 'no console errors')
  await browser.close()
}

try {
await run('mobile', { ...devices['iPhone 14'] })
await run('desktop', { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 })
console.log('ALL PASSED')
} catch (e) { console.error(e.message.split('\n')[0]); process.exit(1) }
