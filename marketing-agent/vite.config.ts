import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { localTtsPlugin } from './vite/localTtsPlugin'
import { ffmpegRenderPlugin } from './vite/ffmpegRenderPlugin'


function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

function pexelsProxy(env: Record<string, string>) {
  const key = env.VITE_PEXELS_API_KEY?.trim() ?? ''
  return {
    target: 'https://api.pexels.com',
    changeOrigin: true,
    rewrite: (p: string) => p.replace(/^\/pexels-api/, ''),
    headers: key ? { Authorization: key } : undefined,
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
  plugins: [
    figmaAssetResolver(),
    localTtsPlugin(),
    ffmpegRenderPlugin(),
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  server: {
    proxy: {
      '/tavus-api': {
        target: 'https://tavusapi.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/tavus-api/, ''),
      },
      '/wavespeed-api': {
        target: 'https://api.wavespeed.ai',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/wavespeed-api/, ''),
      },
      '/elevenlabs-api': {
        target: 'https://api.elevenlabs.io',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/elevenlabs-api/, ''),
      },
      '/pexels-api': pexelsProxy(env),
    },
  },

  preview: {
    proxy: {
      '/tavus-api': {
        target: 'https://tavusapi.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/tavus-api/, ''),
      },
      '/wavespeed-api': {
        target: 'https://api.wavespeed.ai',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/wavespeed-api/, ''),
      },
      '/elevenlabs-api': {
        target: 'https://api.elevenlabs.io',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/elevenlabs-api/, ''),
      },
      '/pexels-api': pexelsProxy(env),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
  }
})
