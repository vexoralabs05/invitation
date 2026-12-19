import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GitHub Pages uses a custom domain at the root. For a project subpath,
// change base to '/<repository-name>/'.
export default defineConfig({ plugins: [react(), tailwindcss()], base: '/' })