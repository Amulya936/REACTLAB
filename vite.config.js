import { defineConfig } from "vite";

export default defineConfig({
  build: {
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          "charts-vendor": ["chart.js", "react-chartjs-2"],
          "icons-vendor": ["lucide-react"],
          "http-vendor": ["axios"]
        }
      }
    }
  }
});
