import { defineConfig } from 'vite'
import react from "@vitejs/plugin-react-swc";
import api from "vite-plugin-api-routes";
import { resolve } from "node:path";

// https://vite.dev/config/
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        public: resolve(__dirname, "index.html"),
        admin: resolve(__dirname, "admin/index.html"),
      },
    },
  },
  server: {
    port: 8081,
    cors: true,
    allowedHosts: [
      'a63f-181-115-171-155.ngrok-free.app'
    ]
  },
  plugins: [
    react(),
    api({
      configure: "src/server/configure.js",
      mode: "isolated",
      dirs: [
        {
          dir: "src/server/api-survey",
          route: "/",
        },
        {
          dir: "src/server/api-dev",
          route: "/dev",
        },
      ],
      clientMinify: true,
    }),
  ],
})
