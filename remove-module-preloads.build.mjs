import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const clientDistPath = resolve(__dirname, 'dist', 'apps', 'client');

let count = 0;

for (const entry of readdirSync(clientDistPath, { withFileTypes: true })) {
  if (!entry.isDirectory()) {
    continue;
  }

  const indexHtmlPath = join(clientDistPath, entry.name, 'index.html');

  let indexHtml;

  try {
    indexHtml = readFileSync(indexHtmlPath, 'utf8');
  } catch {
    continue;
  }

  // Remove the modulepreload hints for the static import graph: the chunks
  // are fetched anyway when the entry module executes, while the preload
  // hints compete with the first paint for bandwidth
  const strippedIndexHtml = indexHtml.replace(
    /<link rel="modulepreload"[^>]*>/g,
    () => {
      count += 1;

      return '';
    }
  );

  if (strippedIndexHtml !== indexHtml) {
    writeFileSync(indexHtmlPath, strippedIndexHtml);
  }
}

console.log(`Removed ${count} modulepreload hints`);
