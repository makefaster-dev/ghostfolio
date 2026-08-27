import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  brotliCompressSync,
  constants as zlibConstants,
  gzipSync
} from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const COMPRESSIBLE_FILE_EXTENSIONS = [
  '.css',
  '.html',
  '.js',
  '.json',
  '.svg',
  '.txt',
  '.webmanifest',
  '.xml'
];
const MINIMUM_SIZE_IN_BYTES = 1024;

const clientDistPath = resolve(__dirname, 'dist', 'apps', 'client');

let fileCount = 0;
let originalSizeInBytes = 0;
let brotliSizeInBytes = 0;

function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);

    if (entry.isDirectory()) {
      walk(path);
    } else if (
      entry.isFile() &&
      COMPRESSIBLE_FILE_EXTENSIONS.includes(extname(entry.name)) &&
      statSync(path).size >= MINIMUM_SIZE_IN_BYTES
    ) {
      const content = readFileSync(path);

      const brotli = brotliCompressSync(content, {
        params: {
          [zlibConstants.BROTLI_PARAM_QUALITY]: 11,
          [zlibConstants.BROTLI_PARAM_SIZE_HINT]: content.length
        }
      });
      const gzip = gzipSync(content, { level: 9 });

      if (brotli.length < content.length) {
        writeFileSync(`${path}.br`, brotli);
      }

      if (gzip.length < content.length) {
        writeFileSync(`${path}.gz`, gzip);
      }

      fileCount += 1;
      originalSizeInBytes += content.length;
      brotliSizeInBytes += Math.min(brotli.length, content.length);
    }
  }
}

try {
  walk(clientDistPath);

  console.log(
    `Precompressed ${fileCount} static assets: ${(
      originalSizeInBytes /
      1024 /
      1024
    ).toFixed(1)} MB -> ${(brotliSizeInBytes / 1024 / 1024).toFixed(
      1
    )} MB (brotli)`
  );
} catch (error) {
  console.error('Error occurred:', error);
}
