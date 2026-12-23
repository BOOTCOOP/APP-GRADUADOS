import { rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";
import { version } from "./package.json";

// public/ota/ guarda el manifiesto y los zips de cada OTA publicado: los sirve Pages
// y la app los baja de ahí. Vite copia todo public/, así que sin esto cada zip viejo
// viajaba adentro del AAB y del IPA (89 MB en la 2.1.6).
const sinBundlesOta = () => {
  let outDir = "";
  return {
    name: "sin-bundles-ota",
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    closeBundle() {
      rmSync(join(outDir, "ota"), { recursive: true, force: true });
    },
  };
};

// CAPACITOR_BUILD=1 → build para el shell nativo (el WebView sirve desde /).
// Sin la flag, el build de producción usa la base de GitHub Pages. Dev siempre "/".
export default defineConfig(({ command }) => {
  const esCapacitor = process.env.CAPACITOR_BUILD === "1";
  return {
    base: esCapacitor || command === "serve" ? "/" : "/APP-GRADUADOS/",
    plugins: [vue(), esCapacitor && sinBundlesOta()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 8080 },
    define: {
      // Versión del bundle JS (fuente de verdad: package.json); la leen Menu.vue y otaUpdate.ts
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(version),
      // Flags de Vue: la app usa Options API en algunas vistas + Vuex
      __VUE_OPTIONS_API__: true,
      __VUE_PROD_DEVTOOLS__: false,
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
    },
    build: {
      outDir: "dist",
      // Piso de transpilación alineado a .browserslistrc: los bundles OTA van a
      // WebViews de instalaciones existentes, no subir sin coordinar con un release.
      target: ["chrome61", "firefox63", "safari13", "edge79"],
    },
    test: {
      globals: true,
      environment: "jsdom",
      include: ["tests/unit/**/*.spec.ts"],
      deps: {
        // Ionic/Stencil usan directory imports que Node ESM no soporta: el
        // optimizador los pre-bundlea (ex transformIgnorePatterns de Jest).
        optimizer: {
          client: { enabled: true, include: ["@ionic/vue", "@ionic/vue-router", "@ionic/core", "@stencil/core", "ionicons"] },
          ssr: { enabled: true, include: ["@ionic/vue", "@ionic/vue-router", "@ionic/core", "@stencil/core", "ionicons"] },
        },
      },
    },
  };
});
