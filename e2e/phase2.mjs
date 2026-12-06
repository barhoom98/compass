// اختبار المرحلة 2: الأسئلة التكيفية من Claude، مع API وهمي (Playwright route).
// بيتأكد من: الهيدرات، النموذج، structured outputs، إعادة المحاولة لما يفشل التحقق،
// إعادة المحاولة التلقائية على 529، رسالة خطأ المفتاح، الإشارات، والإنهاء.
import { createRequire } from 'node:module'
import { mkdirSync } from 'node:fs'
const { chromium, devices } = createRequire(import.meta.url)('playwright')

const BASE = process.env.E2E_URL ?? 'http://localhost:4173/compass/'
const OUT = 'e2e/out'
mkdirSync(OUT, { recursive: true })
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m) }
const log = (...a) => console.log('✓', ...a)
const KEY = 'sk-ant-test-' + 'k'.repeat(40)
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, OPTIONS' }

const AXES = ['story', 'skills', 'projects', 'time', 'track', 'personality', 'social', 'resources']
const TYPES = ['single', 'multi', 'scale', 'single', 'text']

function fakeQuestion(n) {
  const axis = AXES[n % 8], type = n === 4 ? 'text' : TYPES[n % 5] === 'text' ? 'single' : TYPES[n % 5]
  return {
    id: `q${n}`, axis, type, allow_other: type === 'single' || type === 'multi',
    question: `سؤال تكيفي رقم ${n + 1} عن محور ${axis}؟`,
    options: type === 'single' || type === 'multi' ? ['خيار أول', 'خيار ثاني', 'خيار ثالث'] : [],
    scale_labels: type === 'scale' ? ['قليل', 'كثير'] : [],
    why_asking: 'عشان أفهم وضعك أكثر.',
  }
}
const message = (obj) => ({
  id: 'msg_test', type: 'message', role: 'assistant', model: 'claude-haiku-5-5',
  content: [{ type: 'text', text: JSON.stringify(obj) }],
  stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 10 },
})

async function run(name, ctxOpts) {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ ...ctxOpts, locale: 'ar', reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const shot = (n) => page.screenshot({ path: `${OUT}/p2-${name}-${n}.png` })

  const state = { calls: 0, mode: 'ok', sawInvalid: false, sawRetryFeedback: false, sent529: false, headersOk: true, bodyOk: true }
  await page.route('https://api.anthropic.com/**', async (route) => {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    state.calls++
    const h = req.headers()
    const k = state.key ?? KEY
    if (h['anthropic-dangerous-direct-browser-access'] !== 'true' || (h['x-api-key'] !== k && h['authorization'] !== `Bearer ${k}`)) state.headersOk = false
    const body = req.postDataJSON()
    if (body.model !== 'claude-haiku-5-5' || body.output_config?.format?.type !== 'json_schema' || !body.system?.[0]?.cache_control) state.bodyOk = false
    if (state.mode === 'auth') return route.fulfill({ status: 401, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } }) })

    const ctxText = body.messages[0].content
    const n = Number(/Adaptive questions answered: (\d+)/.exec(ctxText)[1])
    if (ctxText.includes('YOUR PREVIOUS OUTPUT WAS REJECTED')) state.sawRetryFeedback = true
    // سؤال 3: أول محاولة مخرج غلط (فيه خيار «غير هيك») → لازم التطبيق يعيد المحاولة
    if (n === 2 && !state.sawInvalid) {
      state.sawInvalid = true
      const q = fakeQuestion(n); q.options = ['أ', 'ب', 'غير هيك']
      return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify(message({ signals: [], done: false, question: q })) })
    }
    // سؤال 6: خطأ 529 مرة وحدة → SDK بيعيد لحاله
    if (n === 5 && !state.sent529) {
      state.sent529 = true
      return route.fulfill({ status: 529, headers: { ...CORS, 'content-type': 'application/json' }, body: JSON.stringify({ type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }) })
    }
    const signals = /LAST ANSWER[^\n]*\nA: .*(كتبت|wrote own answer)/.test(ctxText) || /LAST ANSWER[^]*A: [^\n]*مشروع/.test(ctxText)
      ? [{ kind: 'skill', text: 'بيعرف يبرمج' }, { kind: 'fear', text: 'خايف من الانتقاد' }] : []
    const done = n >= 18
    await new Promise((r) => setTimeout(r, 60))
    return route.fulfill({ status: 200, headers: { ...CORS, 'content-type': 'application/json' },
      body: JSON.stringify(message({ signals, done, question: done ? null : fakeQuestion(n) })) })
  })

  // 1) مفتاح غلط → رسالة واضحة
  await page.goto(BASE + '#/settings')
  await page.getByLabel('المفتاح').fill(KEY)
  await page.getByRole('button', { name: 'احفظ المفتاح' }).click()
  state.mode = 'auth'
  await page.goto(BASE + '#/quiz')
  await page.getByText('المفتاح مش صحيح').waitFor({ timeout: 8000 })
  await shot('01-auth-error')
  log(name, 'wrong key → Arabic error + retry button')
  state.mode = 'ok'
  await page.getByRole('button', { name: 'جرّب مرة ثانية' }).click()

  // 2) الرحلة كاملة
  let answered = 0
  for (let guard = 0; guard < 90; guard++) {
    const h1 = page.locator('main h1').first()
    await h1.waitFor({ timeout: 10000 })
    await page.waitForTimeout(80)
    const title = await h1.textContent()
    if (title.includes('خلصنا')) break
    if (answered === 0) { assert(title.includes('سؤال تكيفي رقم 1'), 'first question from Claude'); await shot('02-ai-question') }
    const scale = page.getByRole('radio', { name: /^[1-5] من 5$/ })
    if (await scale.count()) await scale.nth(3).click()
    else if (await page.getByRole('checkbox').count()) { await page.getByRole('checkbox').first().click(); await page.getByRole('button', { name: 'التالي ←' }).click() }
    else if (await page.getByRole('radio').count()) {
      if (title.includes('رقم 1')) { // «غير هيك» مع نص → لازم يطلع منه إشارات
        await page.getByRole('radio', { name: 'غير هيك، بكتب جوابي' }).click()
        await page.getByLabel('جوابك').fill('عندي مشروع برمجة صغير')
        await page.getByRole('button', { name: 'التالي ←' }).click()
      } else await page.getByRole('radio').first().click()
    } else { await page.getByLabel('جوابك').fill('فكرة 1\nفكرة 2'); await page.getByRole('button', { name: 'التالي ←' }).click() }
    answered++
    await page.waitForFunction((t) => document.querySelector('main h1')?.textContent !== t, title, { timeout: 10000 }).catch(() => {})
  }
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('ibda.v1.session')))
  const adaptive = s.steps.filter((x) => x.question.source === 'ai').length
  const ipip = s.steps.filter((x) => x.question.source === 'ipip' && x.answer).length
  assert(s.status === 'done', 'session done')
  assert(adaptive === 18 && ipip === 20, `18 adaptive + 20 IPIP (got ${adaptive} + ${ipip})`)
  log(name, `finished: ${adaptive} adaptive + ${ipip} IPIP, ${state.calls} API calls`)
  assert(state.headersOk, 'browser-access header + API key sent on every call')
  assert(state.bodyOk, 'model=claude-haiku-5-5, json_schema output, cached system prompt')
  log(name, 'headers + request body')
  assert(state.sawInvalid && state.sawRetryFeedback, 'invalid output → retry with feedback')
  log(name, 'invalid JSON question → retried with feedback')
  assert(state.sent529, '529 sent'); log(name, '529 overloaded → SDK auto-retry')
  const q1 = s.steps.find((x) => x.question.source === 'ai')
  assert(q1.question.allow_other && q1.question.options.length === 3, '"other" appended by app, not by model')
  assert(s.signals.some((x) => x.text === 'بيعرف يبرمج' && x.fromQuestionId === q1.question.id), 'signals saved from written answer')
  assert(new Set(s.extractedFrom).size === s.extractedFrom.length, 'signals not extracted twice')
  log(name, `signals saved (${s.signals.length}), no double extraction`)
  await shot('03-done')
  assert(errors.length === 0, 'no page errors: ' + errors.join(' | '))
  await browser.close()
}

try {
  await run('mobile', { ...devices['iPhone 14'] })
  console.log('PHASE 2 PASSED')
} catch (e) { console.error(e.message.split('\n')[0]); process.exit(1) }
