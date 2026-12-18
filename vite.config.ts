import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

function resolveBase(command: 'build' | 'serve'): string {
  if (command === 'serve') {
    return '/'
  }

  const envBase = process.env.BASE_PATH
  if (envBase === undefined) {
    return '/wheres-rust/'
  }

  if (envBase === '' || envBase === '/') {
    return '/'
  }

  return envBase.endsWith('/') ? envBase : `${envBase}/`
}

function collectFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectFiles(full))
    } else {
      results.push(full)
    }
  }
  return results
}

function pwaPrecachePlugin(): Plugin {
  let outDir = 'dist'
  let rootDir = process.cwd()

  return {
    name: 'pwa-precache-sw',
    apply: 'build',
    configResolved(config) {
      rootDir = config.root
      outDir = config.build.outDir
    },
    closeBundle() {
      const distDir = join(rootDir, outDir)
      const swPath = join(distDir, 'sw.js')
      const files = collectFiles(distDir)
        .map((f) => relative(distDir, f).replace(/\\/g, '/'))
        .filter((rel) => rel !== 'sw.js')
        .sort()

      const hash = createHash('sha256')
        .update(files.join('\n'))
        .digest('hex')
        .slice(0, 12)

      const precacheList = ['./', ...files.map((rel) => `./${rel}`)]
      const source = readFileSync(swPath, 'utf8')
        .replace(
          "const CACHE_VERSION = 'dev'; /* __SW_VERSION__ */",
          `const CACHE_VERSION = ${JSON.stringify(hash)};`
        )
        .replace(
          "const PRECACHE_ASSETS = ['./']; /* __SW_PRECACHE__ */",
          `const PRECACHE_ASSETS = ${JSON.stringify(precacheList)};`
        )

      writeFileSync(swPath, source, 'utf8')
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [tailwindcss(), svelte(), pwaPrecachePlugin()],
  base: resolveBase(command),
}))
