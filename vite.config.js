import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// base './' يخلي المشروع يشتغل على GitHub Pages داخل مسار فرعي
export default defineConfig({ base: './', plugins: [react()] })
