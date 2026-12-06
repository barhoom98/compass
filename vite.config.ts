import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// المسار الأساسي = اسم المستودع على GitHub Pages. ممكن تغيّره بمتغير BASE_PATH.
const base = process.env.BASE_PATH ?? '/ibda-bihatha/'

// سياسة أمان المحتوى: بتنضاف بالبناء النهائي بس (وضع التطوير بيحتاج سكربتات inline).
// الاتصال الوحيد المسموح لبرّا هو api.anthropic.com.
const csp = (): Plugin => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml(html) {
    const policy = [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self' data:",
      "img-src 'self' data: blob:",
      "connect-src 'self' https://api.anthropic.com",
      "base-uri 'self'",
      "form-action 'none'",
    ].join('; ')
    return html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`)
  },
})

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), csp()],
})
