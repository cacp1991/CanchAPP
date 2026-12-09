import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '../../..');
const outputPath = resolve(
  repoRoot,
  'dist/apps/front/browser/runtime-config.json',
);

const rawValue = (process.env['API_BASE_URL'] ?? '').trim();
const isVercel = Boolean(process.env['VERCEL']);
const fallback = '/api';

if (isVercel && !rawValue) {
  console.error(
    '[deploy] Falta API_BASE_URL en Vercel. Configúrala con la URL de Render, por ejemplo: https://canchapp-api.onrender.com/api',
  );
  process.exit(1);
}

const apiBaseUrl = (rawValue || fallback).replace(/\/+$/, '');
const isValid = /^https?:\/\//i.test(apiBaseUrl) || apiBaseUrl.startsWith('/');

if (!isValid) {
  console.error(
    `[deploy] API_BASE_URL inválida: "${rawValue}". Usa una URL absoluta (https://...) o una ruta relativa que empiece por "/".`,
  );
  process.exit(1);
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(
  outputPath,
  `${JSON.stringify({ apiBaseUrl }, null, 2)}\n`,
  'utf8',
);

console.log(`[deploy] runtime-config.json -> ${apiBaseUrl}`);
