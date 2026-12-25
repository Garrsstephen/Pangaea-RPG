import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const nodeModulesDir = path.join(rootDir, 'node_modules');

if (!fs.existsSync(nodeModulesDir)) {
  process.exit(0);
}

function safeRm(targetPath) {
  try {
    if (fs.existsSync(targetPath)) {
      fs.rmSync(targetPath, { recursive: true, force: true });
    }
  } catch {
    // Ignore permission or busy-file errors
  }
}

function isGlibcLinux() {
  if (process.platform !== 'linux') return false;
  try {
    const report = process.report?.getReport?.();
    if (report && typeof report === 'object' && 'header' in report) {
      return Boolean(report.header?.glibcVersionRuntime);
    }
  } catch {
    // Fallback below
  }
  return fs.existsSync('/lib/x86_64-linux-gnu/libc.so.6') || fs.existsSync('/lib64/ld-linux-x86-64.so.2');
}

function isMuslLinux() {
  if (process.platform !== 'linux') return false;
  if (isGlibcLinux()) return false;
  return fs.existsSync('/lib/ld-musl-x86_64.so.1') || fs.existsSync('/etc/alpine-release');
}

// 1. Remove wrong-libc optional native binaries and unused WASM fallback when native binary exists
const glibc = isGlibcLinux();
const musl = isMuslLinux();

if (glibc) {
  safeRm(path.join(nodeModulesDir, 'lightningcss-linux-x64-musl'));
  safeRm(path.join(nodeModulesDir, '@tailwindcss', 'oxide-linux-x64-musl'));
  safeRm(path.join(nodeModulesDir, '@rollup', 'rollup-linux-x64-musl'));
  if (fs.existsSync(path.join(nodeModulesDir, '@tailwindcss', 'oxide-linux-x64-gnu'))) {
    safeRm(path.join(nodeModulesDir, '@tailwindcss', 'oxide-wasm32-wasi'));
  }
} else if (musl) {
  safeRm(path.join(nodeModulesDir, 'lightningcss-linux-x64-gnu'));
  safeRm(path.join(nodeModulesDir, '@tailwindcss', 'oxide-linux-x64-gnu'));
  safeRm(path.join(nodeModulesDir, '@rollup', 'rollup-linux-x64-gnu'));
  if (fs.existsSync(path.join(nodeModulesDir, '@tailwindcss', 'oxide-linux-x64-musl'))) {
    safeRm(path.join(nodeModulesDir, '@tailwindcss', 'oxide-wasm32-wasi'));
  }
}

// 2. Remove unused non-browser Firebase Auth targets (keep browser esm/cjs and .d.ts types)
const fbAuthDist = path.join(nodeModulesDir, '@firebase', 'auth', 'dist');
for (const unusedTarget of ['rn', 'cordova', 'cordova-esm', 'node', 'node-esm', 'web-extension-cjs', 'web-extension-esm']) {
  safeRm(path.join(fbAuthDist, unusedTarget));
}

// 3. Remove unused React profiling bundles
for (const pkg of ['react', 'react-dom']) {
  const cjsDir = path.join(nodeModulesDir, pkg, 'cjs');
  if (fs.existsSync(cjsDir)) {
    for (const file of fs.readdirSync(cjsDir)) {
      if (file.includes('profiling')) {
        safeRm(path.join(cjsDir, file));
      }
    }
  }
}

// 4. Remove non-English TypeScript compiler diagnostic locales (keep English default)
const tsLibDir = path.join(nodeModulesDir, 'typescript', 'lib');
for (const locale of ['cs', 'de', 'es', 'fr', 'it', 'ja', 'ko', 'pl', 'pt-br', 'ru', 'tr', 'zh-cn', 'zh-tw']) {
  safeRm(path.join(tsLibDir, locale));
}

// 5. Remove unused optional peer tsx (server.ts runs natively via Node 22)
safeRm(path.join(nodeModulesDir, 'tsx'));

// 6. Remove transient Vite/tooling caches only during postinstall (not during build,
// so an active Vite dev server serving /node_modules/.vite/deps/* is not broken).
const shouldPruneViteCache =
  process.argv.includes('--prune-vite') ||
  process.env.npm_lifecycle_event === 'postinstall';
if (shouldPruneViteCache) {
  safeRm(path.join(nodeModulesDir, '.vite'));
  safeRm(path.join(nodeModulesDir, '.vite-temp'));
  safeRm(path.join(nodeModulesDir, '.cache'));
}

// 5. Recursively strip .map source maps, .flow types, and markdown docs from node_modules
function walkAndClean(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (
        entry.name === '.bin' ||
        (!shouldPruneViteCache && (entry.name === '.vite' || entry.name === '.vite-temp'))
      ) {
        continue;
      }
      walkAndClean(fullPath);
    } else if (entry.isFile()) {
      const lower = entry.name.toLowerCase();
      if (
        lower.endsWith('.map') ||
        lower.endsWith('.flow') ||
        lower.endsWith('.md') ||
        lower === 'changelog' ||
        lower === 'license.txt'
      ) {
        safeRm(fullPath);
      }
    }
  }
}

walkAndClean(nodeModulesDir);
