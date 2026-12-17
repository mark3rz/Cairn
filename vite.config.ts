import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { claudeProxy } from './server/claudeProxy.ts'

export default defineConfig(({ mode }) => {
  // Empty prefix loads ANTHROPIC_API_KEY and CAIRN_ENGINE for the local server only. Vite still exposes only VITE_ vars to the page.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), claudeProxy(env, process.cwd())],
  }
})
