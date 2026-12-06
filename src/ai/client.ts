import Anthropic from '@anthropic-ai/sdk'

export const MODELS = {
  questions: 'claude-haiku-5-5',
  report: 'claude-sonnet-5-5',
} as const

/**
 * الاتصال من المتصفح مباشرة. dangerouslyAllowBrowser بيبعت الهيدر
 * anthropic-dangerous-direct-browser-access: true. المفتاح من localStorage بس.
 */
export function makeClient(apiKey: string) {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 2, timeout: 120_000 })
}

/** خطأ برسالة عربية مفهومة للمستخدم */
export class FriendlyError extends Error {
  constructor(message: string, readonly kind: 'auth' | 'rate' | 'network' | 'server' | 'refusal' | 'invalid' | 'billing' | 'other') {
    super(message)
  }
}

export function toFriendly(e: unknown): FriendlyError {
  if (e instanceof FriendlyError) return e
  if (e instanceof Anthropic.AuthenticationError) return new FriendlyError('المفتاح مش صحيح أو انلغى. افحصه من الإعدادات.', 'auth')
  if (e instanceof Anthropic.PermissionDeniedError) return new FriendlyError('المفتاح ما إله صلاحية على هالموديل. افحص إعدادات حسابك بـ Console.', 'auth')
  if (e instanceof Anthropic.RateLimitError) return new FriendlyError('وصلت حد الطلبات المسموح. استنى دقيقة وجرّب مرة ثانية.', 'rate')
  if (e instanceof Anthropic.PaymentRequiredError) return new FriendlyError('الرصيد خلص أو في مشكلة بالدفع بحسابك على Console.', 'billing')
  if (e instanceof Anthropic.BadRequestError) {
    const msg = String((e.error as { error?: { message?: string } })?.error?.message ?? e.message)
    if (/credit|balance/i.test(msg)) return new FriendlyError('الرصيد بحسابك على Console خلص. اشحن رصيد وجرّب.', 'billing')
    return new FriendlyError(`الطلب انرفض: ${msg}`, 'other')
  }
  if (e instanceof Anthropic.APIConnectionError) return new FriendlyError('ما قدرت أوصل لـ Claude. تأكد من النت وجرّب كمان مرة.', 'network')
  if (e instanceof Anthropic.InternalServerError) return new FriendlyError('خوادم Claude مضغوطة هلّق. جرّب بعد شوي.', 'server')
  if (e instanceof Anthropic.APIError) return new FriendlyError(`صار خطأ من Claude (${e.status ?? '?'}). جرّب مرة ثانية.`, 'other')
  return new FriendlyError(e instanceof Error ? e.message : 'صار خطأ غير متوقع', 'other')
}
