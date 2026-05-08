import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const backendPort = process.env.BACKEND_PORT ?? "3030";
const backendUrl = `http://localhost:${backendPort}`;
const frontendPort = Number(process.env.FRONTEND_PORT ?? 5173);

export default defineConfig({
  plugins: [react()],
  server: {
    port: frontendPort,
    proxy: {
      "/api": backendUrl,
      "/assets/remotion": backendUrl,
      "/assets/remotion-history": backendUrl,
      "/assets/hyperframes-renders": backendUrl,
    },
  },
});
