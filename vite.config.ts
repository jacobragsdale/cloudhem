import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rolldownOptions: {
      output: {
        // Cache Three's math/scene graph and WebGL renderer across game updates.
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /\/three\/build\/three\.core\.js$/ },
            { name: 'three-webgl', test: /\/three\/build\/three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
