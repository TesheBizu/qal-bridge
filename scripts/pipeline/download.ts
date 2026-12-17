/**
 * Downloads source files into a local cache and records what was used in
 * data/sources.lock.json, so every build says exactly which data it came from.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Download } from './sources.ts';

export type LockEntry = { url: string; sha256: string; bytes: number; retrieved: string };
export type Lock = Record<string, LockEntry>;

export function readLock(path: string): Lock {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Lock) : {};
}

export function writeLock(path: string, lock: Lock): void {
  const sorted = Object.fromEntries(Object.entries(lock).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(path, JSON.stringify(sorted, null, 2) + '\n');
}

function sha256(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

/**
 * Returns the file's contents, downloading it when it is not cached or when
 * `refresh` is set. Updates `lock` in place.
 */
export async function fetchSource(
  download: Download,
  cacheDir: string,
  lock: Lock,
  refresh: boolean,
): Promise<string> {
  mkdirSync(cacheDir, { recursive: true });
  const path = join(cacheDir, download.file);

  if (refresh || !existsSync(path)) {
    console.log(`Downloading ${download.url}`);
    const response = await fetch(download.url);
    if (!response.ok) {
      throw new Error(
        `Download failed (${response.status} ${response.statusText}): ${download.url}`,
      );
    }
    const data = Buffer.from(await response.arrayBuffer());
    const expected = Number(response.headers.get('content-length') ?? 0);
    // A compressed answer is longer once unpacked, so only a shorter file is an error.
    if (data.length < expected) {
      throw new Error(
        `Download was cut short (${data.length} of ${expected} bytes): ${download.url}`,
      );
    }
    writeFileSync(path, data);
    lock[download.file] = {
      url: download.url,
      sha256: sha256(data),
      bytes: data.length,
      retrieved: new Date().toISOString().slice(0, 10),
    };
  }

  const data = readFileSync(path);
  const hash = sha256(data);
  const locked = lock[download.file];
  if (!locked) {
    lock[download.file] = {
      url: download.url,
      sha256: hash,
      bytes: data.length,
      retrieved: new Date().toISOString().slice(0, 10),
    };
  } else if (locked.sha256 !== hash) {
    console.warn(
      `Note: cached ${download.file} differs from data/sources.lock.json. ` +
        'The lock file now records the cached copy.',
    );
    lock[download.file] = { ...locked, sha256: hash, bytes: data.length };
  }
  return data.toString('utf8');
}
