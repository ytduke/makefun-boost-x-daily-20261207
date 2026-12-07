// Entry program for the make.fun bounty "Boost make.fun's newest posts on X",
// slug boost-x-daily-20261207-2000. Node 22, standard library only, no network.
//
// The entry itself is four posts on X, all from @Audrey2ug: each one quotes a
// different post of @makefunai from the pool floor
// https://x.com/makefunai/status/2129538928789303646 on, carries make.fun or
// @makefunai plus the play code makefun-bead-rainbow-calypso in its own words,
// and the pool post it answers is liked by @Audrey2ug before submission.
// This program only hands in those posts' addresses: it reads POSTS.json,
// checks every address is a well-formed public X status URL from one account,
// with no repeats and no placeholder text, and writes an exact copy of the
// file to the output directory. Nothing it writes is scored; the house reads
// POSTS.json from the repository and the posts themselves from X.
//
// Run it outside the grader's container with:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOUNTY_SLUG = 'boost-x-daily-20261207-2000';
const PLAY_CODE = 'makefun-bead-rainbow-calypso';
const POOL_FLOOR_URL = 'https://x.com/makefunai/status/2129538928789303646';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// An X status address, with an optional trailing slash, query or fragment,
// which the house reads past. The handle is 1-15 word characters, the id is
// 10-25 digits.
const STATUS_URL =
  /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,25})(?:\/|[?#].*)?$/;

type ListedPost = { url: string; handle: string; id: string };

function die(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function readPostList(): unknown {
  const path = join(botDir, 'POSTS.json');
  if (!existsSync(path)) die(`POSTS.json not found in ${botDir}`);
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch (err) {
    die(`could not read ${path}: ${(err as Error).message}`);
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    die(`POSTS.json is not valid JSON: ${(err as Error).message}`);
  }
}

function toListedPosts(value: unknown): ListedPost[] {
  if (!value || typeof value !== 'object' || !Array.isArray((value as { posts?: unknown }).posts)) {
    die('POSTS.json must look like {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
  }
  const rawList = (value as { posts: unknown[] }).posts;
  if (rawList.length < 1 || rawList.length > 4) {
    die(`POSTS.json must name 1 to 4 posts, found ${rawList.length}`);
  }
  const posts: ListedPost[] = [];
  const seenIds = new Set<string>();
  for (const item of rawList) {
    if (typeof item !== 'string') die(`every post must be a string address, found ${typeof item}`);
    const url = item.trim();
    if (url.length === 0) die('POSTS.json names an empty post address');
    if (url.includes('<') || url.includes('>')) {
      die(`placeholder text is not a post address: ${url}`);
    }
    const match = url.match(STATUS_URL);
    if (!match) die(`not a valid X status address: ${url}`);
    const [, handle, id] = match;
    if (seenIds.has(id)) die(`the same post is named twice: ${url}`);
    seenIds.add(id);
    posts.push({ url, handle, id });
  }
  const handles = new Set(posts.map((post) => post.handle.toLowerCase()));
  if (handles.size !== 1) {
    die(`all posts must come from one X account, found: ${[...handles].join(', ')}`);
  }
  return posts;
}

function main(): void {
  const raw = readPostList();
  const posts = toListedPosts(raw);
  const handle = posts[0].handle;

  mkdirSync(outDir, { recursive: true });
  const sourcePath = join(botDir, 'POSTS.json');
  const targetPath = join(outDir, 'POSTS.json');
  const sourceText = readFileSync(sourcePath, 'utf8');
  const writtenBytes = Buffer.byteLength(sourceText, 'utf8');
  try {
    writeFileSync(targetPath, sourceText, 'utf8');
  } catch (err) {
    die(`could not write ${targetPath}: ${(err as Error).message}`);
  }

  // Read the copy back and compare it with the input, so a short or failed
  // write never looks like a success.
  let copied: string;
  try {
    copied = readFileSync(targetPath, 'utf8');
  } catch (err) {
    die(`could not read back ${targetPath}: ${(err as Error).message}`);
  }
  if (copied !== sourceText) die('the copy of POSTS.json does not match the input byte for byte');

  console.log(`ok: ${posts.length} post(s) from @${handle} for ${BOUNTY_SLUG}`);
  console.log(`play code ${PLAY_CODE}; pool floor ${POOL_FLOOR_URL}`);
  for (const post of posts) console.log(` - ${post.url} (id ${post.id})`);
  console.log(`wrote ${writtenBytes} bytes to ${targetPath}`);
}

main();
