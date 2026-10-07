import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const __dirname = dirname(fileURLToPath(import.meta.url))

// Staging is behind Cloudflare Access (2026-10-07), so the dev proxy carries a
// service token. It lives in .env.local (gitignored). The prefix is not VITE_,
// so Vite never puts it in the client bundle; it only reaches the proxy here.
const STAGING = 'https://chess-problems-staging.pages.dev'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, 'STAGING_ACCESS_')
  const accessHeaders: Record<string, string> =
    env.STAGING_ACCESS_CLIENT_ID && env.STAGING_ACCESS_CLIENT_SECRET
      ? {
          'CF-Access-Client-Id': env.STAGING_ACCESS_CLIENT_ID,
          'CF-Access-Client-Secret': env.STAGING_ACCESS_CLIENT_SECRET,
        }
      : {}
  return {
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    rollupOptions: {
      // Two pages out of one project: the site, and the board on its own for
      // embedding in someone else's page (dist/embed/index.html -> /embed).
      input: {
        main: resolve(__dirname, 'index.html'),
        embed: resolve(__dirname, 'embed/index.html'),
        // The same board with no name on it, for a page that wants to put its
        // own problem on it (dist/board/index.html -> /board).
        board: resolve(__dirname, 'board/index.html'),
        // The same problem full size, with the variations and the engine
        // (dist/solve/index.html -> /solve).
        solve: resolve(__dirname, 'solve/index.html'),
        // Setting one up: a board to place men on, Popeye to solve it, and the
        // two addresses that come out (dist/make/index.html -> /make).
        make: resolve(__dirname, 'make/index.html'),
        // A photo of a diagram read into a FEN, and the address of an analysis
        // board with it -- /solve?fen= with nothing to solve
        // (dist/scan/index.html -> /scan).
        scan: resolve(__dirname, 'scan/index.html'),
      },
    },
  },
  server: {
    port: 5183,
    host: true,
    strictPort: true,
    proxy: {
      '/api': { target: STAGING, changeOrigin: true, headers: accessHeaders },
    },
    headers: {
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
  },
  // onnxruntime-web finds its wasm next to its own module; pre-bundling moves
  // the module and loses it (the /analysis page's photo reader).
  optimizeDeps: { exclude: ['onnxruntime-web'] },
  clearScreen: false,
  }
})
