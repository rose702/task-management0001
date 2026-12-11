import base44 from "@base44/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  logLevel: 'error', // Suppress warnings, only show errors
  plugins: [
    base44({
      // Support for legacy code that imports the base44 SDK with @/integrations, @/entities, etc.
      // can be removed if the code has been updated to use the new SDK imports from @base44/sdk
      legacySDKImports: process.env.BASE44_LEGACY_SDK_IMPORTS === 'true'
    }),
    react(),
  ],
  // Local dev only: route auth calls through the Vite origin (same-origin
  // Bearer transport) instead of cross-origin to app.base44.com. The plugin
  // already proxies /api/apps + /api/app-logs when the env below is set.
  server: {
    proxy: {
      '/api/auth': {
        target: 'https://app.base44.com',
        changeOrigin: true,
      },
    },
  },
});