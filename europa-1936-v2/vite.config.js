import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const ROOT = path.dirname(fileURLToPath(import.meta.url));

/**
 * 1.0: hotový skript service workeru ze šablony `src/pwa/sw.js` – klasický skript bez `export`, s verzí a se seznamem souborů
 * k předem uložení (vše kromě `index.html`, starších `.woff` a map zdrojů; stránka hry je `./`). Čistá funkce, testuje ji `test/release-1.0.test.js`.
 */
export function swSource(template, version, files) {
  const list = ['./', ...files.filter((f) => f !== 'index.html' && !/\.(woff|map)$/.test(f)).map((f) => `./${f}`)];
  return template
    .replace(/^export /gm, '')
    .replace("'__VERSION__'", JSON.stringify(version))
    .replace("'__PRECACHE__'", JSON.stringify(list));
}

/** 1.0: service worker pro hru bez internetu – při buildu vydá `dist/sw.js`; verze je otisk názvů souborů balíčku a obsahu `public/`. */
function serviceWorker() {
  return {
    name: 'dark-times-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const pubDir = path.join(ROOT, 'public');
      const pub = fs.existsSync(pubDir)
        ? fs.readdirSync(pubDir).filter((f) => !f.startsWith('.') && fs.statSync(path.join(pubDir, f)).isFile()).sort()
        : [];
      const files = [...Object.keys(bundle).sort(), ...pub];
      const hash = createHash('sha256');
      for (const f of files) hash.update(f);
      for (const f of pub) hash.update(fs.readFileSync(path.join(pubDir, f)));
      const template = fs.readFileSync(path.join(ROOT, 'src/pwa/sw.js'), 'utf8');
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: swSource(template, hash.digest('hex').slice(0, 12), files) });
    },
  };
}

/**
 * O3: v balíčku vlákna enginu se data světa nahradí objektem, který vlákno naplní daty od hlavního vlákna (zpráva `init`),
 * aby se 4 MB světa nestahovaly a neukládaly dvakrát. Engine se ve vlákně načítá až potom (dynamický import).
 */
export function worldStub() {
  const ID = '\0dt-world-stub';
  return {
    name: 'dark-times-world-stub',
    enforce: 'pre',
    resolveId(source, importer) {
      if (!importer || !/[\\/]data[\\/]world\.json$/.test(path.resolve(path.dirname(importer), source))) return null;
      return ID;
    },
    load(id) { return id === ID ? 'export default (globalThis.__DT_RAW_WORLD__ ||= {});' : null; },
  };
}

export default defineConfig({
  base: './',                                   // relativní cesty k souborům: web funguje v kořeni domény i v podsložce (Vercel, GitHub Pages, jakýkoli statický hosting)
  plugins: [react(), serviceWorker()],
  worker: {
    format: 'es',                       // O3: vlákno enginu je modul (engine se v něm načte až s daty světa)
    plugins: () => [worldStub()],
  },
  build: {
    assetsDir: '',                      // plochý výstup: všechno vedle index.html, bez podsložek – hotový web přežije i nahrávací nástroj, který poškozuje vnořené cesty
    chunkSizeWarningLimit: 8000,        // svět (provincie, státy, hranice) je jeden velký JSON v balíčku
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.{js,jsx}'],
    setupFiles: ['test/setup.js'],
    testTimeout: 30000,
  },
});
