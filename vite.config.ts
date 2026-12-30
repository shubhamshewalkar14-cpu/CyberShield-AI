import { resolve } from "node:path";
import { cp, rm } from "node:fs/promises";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  input:
    mode === "prototypes"
      ? {
          prototypes: resolve(import.meta.dirname, "prototypes.html"),
          review: resolve(import.meta.dirname, "review.html"),
        }
      : { main: resolve(import.meta.dirname, "index.html") },
  build: {
    emptyOutDir: mode !== "prototypes",
    rolldownOptions: {
      output: {
        strictExecutionOrder: true,
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: "three-engine",
              test: /node_modules[\\/]three[\\/]/,
              minSize: 100_000,
              maxSize: 350_000,
              priority: 20,
            },
            {
              name: "r3f-runtime",
              test: /node_modules[\\/]@react-three[\\/]fiber[\\/]/,
              minSize: 50_000,
              maxSize: 300_000,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  plugins: [
    {
      name: "clean-generated-product-output",
      apply: "build",
      async buildStart() {
        if (mode !== "prototypes") {
          await rm(resolve(import.meta.dirname, "dist"), {
            recursive: true,
            force: true,
          });
        }
      },
    },
    {
      name: "copy-local-review-captures",
      apply: "build",
      async writeBundle(options) {
        await cp(
          resolve(import.meta.dirname, "screenshots"),
          resolve(import.meta.dirname, options.dir ?? "dist", "screenshots"),
          { recursive: true },
        );
      },
    },
  ],
}));
