import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { existsSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';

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

const ENCODINGS = [
  { encoding: 'br', suffix: '.br' },
  { encoding: 'gzip', suffix: '.gz' }
];

/**
 * Serves precompressed (brotli / gzip) sibling files which are generated at
 * build time (see precompress.build.mjs) for static client assets, so that
 * text assets are transferred compressed without the cost of compressing
 * them on every request.
 */
@Injectable()
export class PrecompressedAssetsMiddleware implements NestMiddleware {
  private readonly clientPath = join(__dirname, '..', 'client');

  public use(request: Request, response: Response, next: NextFunction) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return next();
    }

    const path = decodeURIComponent(request.originalUrl.split('?')[0]);
    const extension = extname(path);

    if (!COMPRESSIBLE_FILE_EXTENSIONS.includes(extension)) {
      return next();
    }

    const filePath = normalize(join(this.clientPath, path));

    if (!filePath.startsWith(this.clientPath + sep)) {
      return next();
    }

    const acceptEncoding = String(request.headers['accept-encoding'] ?? '');

    for (const { encoding, suffix } of ENCODINGS) {
      if (
        acceptEncoding.includes(encoding) &&
        existsSync(`${filePath}${suffix}`)
      ) {
        response.type(extension);
        response.setHeader('Content-Encoding', encoding);
        response.setHeader('Vary', 'Accept-Encoding');

        return response.sendFile(`${filePath}${suffix}`, (error) => {
          if (error) {
            next(error);
          }
        });
      }
    }

    return next();
  }
}
