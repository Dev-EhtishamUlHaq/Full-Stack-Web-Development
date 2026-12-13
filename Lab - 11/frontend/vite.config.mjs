import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const pages = readdirSync(import.meta.dirname)
  .filter(file => file.endsWith('.html'))
  .map(file => fileURLToPath(new URL(file, import.meta.url)))

export default {
  build: { rollupOptions: { input: pages } }
}
