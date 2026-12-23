import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const pages = readdirSync(import.meta.dirname)
  .filter(file => file.endsWith('.html'))
  .map(file => fileURLToPath(new URL(file, import.meta.url)))

export default {
  server: {
    host: '127.0.0.1',
    proxy: { '/api/': `http://127.0.0.1:${process.env.PORT || 3012}` }
  },
  build: { rollupOptions: { input: pages } }
}
