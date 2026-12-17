import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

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

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [tailwindcss(), svelte()],
  base: resolveBase(command),
}))
