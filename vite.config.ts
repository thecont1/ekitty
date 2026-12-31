import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";
import { createMrBunglesRouter } from "./server/mrBungles";
import { createMrBunglesProvider } from "./server/mrBunglesProvider";

const PROJECT_ROOT = import.meta.dirname;

/**
 * Storage proxy for dev data files.
 *
 * Local CSVs under client/public/data/ are the canonical
 * privacy-preserving data source; they are served directly from disk.
 */
function vitePluginStorageProxy(): Plugin {
  return {
    name: "storage-proxy",
    configureServer(server: ViteDevServer) {
      server.middlewares.use("/data", async (req, res) => {
        const filename = req.url?.replace(/^\//, "");
        if (!filename) {
          res.writeHead(400, { "Content-Type": "text/plain" });
          res.end("Missing storage key");
          return;
        }

        const localPath = path.join(
          PROJECT_ROOT,
          "client",
          "public",
          "data",
          filename
        );
        if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
          res.writeHead(200, {
            "Content-Type": "text/csv; charset=utf-8",
            "Cache-Control": "no-store",
          });
          fs.createReadStream(localPath).pipe(res);
          return;
        }

        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
      });
    },
  };
}

function vitePluginMrBungles(): Plugin {
  return {
    name: "mr-bungles-api",
    configureServer(server: ViteDevServer) {
      const app = express();
      app.use(
        "/api/mr-bungles",
        createMrBunglesRouter({
          provider: createMrBunglesProvider({
            ...loadEnv(server.config.mode, PROJECT_ROOT, [
              "MR_BUNGLES_",
              "MORPH_",
              "LLM_PROVIDER",
            ]),
            ...process.env,
          }),
        })
      );
      server.middlewares.use(app);
    },
  };
}

function vitePluginCopyFunctions(): Plugin {
  return {
    name: "copy-functions",
    async closeBundle() {
      const outDir = path.resolve(import.meta.dirname, "dist/public");
      const srcDir = path.resolve(import.meta.dirname, "functions");
      if (fs.existsSync(srcDir)) {
        await fs.promises.cp(srcDir, path.join(outDir, "functions"), { recursive: true });
      }
    },
  };
}

const plugins = [
  react(),
  tailwindcss(),
  jsxLocPlugin(),
  vitePluginStorageProxy(),
  vitePluginMrBungles(),
  vitePluginCopyFunctions(),
];

export default defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom"],
          motion: ["framer-motion"],
          camera: ["gsap"],
          validation: ["zod"],
        },
      },
    },
  },
  server: {
    port: 3000,
    strictPort: false, // Will find next available port if 3000 is busy
    host: true,
    allowedHosts: ["localhost", "127.0.0.1"],
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
