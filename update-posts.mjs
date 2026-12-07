// Fill POSTS.json with the real X addresses once the quote posts are live,
// then commit the result. Run from the repository root:
//   node update-posts.mjs <url1> <url2> <url3> <url4>
//
// Every URL must be an https://x.com/Audrey2ug/status/<digits> address
// (twitter.com works too). All of them must come from @Audrey2ug, each one a
// different post, and there must be between 1 and 4 of them. The script only
// rewrites POSTS.json; it posts nothing and talks to no network.

import { writeFileSync } from 'node:fs';

const EXPECTED_HANDLE = 'Audrey2ug';
const ADDRESS =
  /^https:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,25})$/;

function usage() {
  console.error('usage: node update-posts.mjs <url1> [url2 url3 url4]');
  process.exit(1);
}

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

const given = process.argv.slice(2);
if (given.length < 1 || given.length > 4) usage();

const problems = [];
const ids = new Set();
const urls = [];
for (const raw of given) {
  const url = raw.trim();
  const match = url.match(ADDRESS);
  if (!match) {
    problems.push(`not a valid X status address: ${raw}`);
    continue;
  }
  if (match[1] !== EXPECTED_HANDLE) {
    problems.push(`expected @${EXPECTED_HANDLE}, got @${match[1]}: ${url}`);
    continue;
  }
  if (ids.has(match[2])) {
    problems.push(`duplicate post id: ${match[2]}`);
    continue;
  }
  ids.add(match[2]);
  urls.push(url);
}
if (problems.length > 0) {
  for (const problem of problems) console.error(`error: ${problem}`);
  process.exit(1);
}

const text = JSON.stringify({ posts: urls }, null, 2) + '\n';
writeFileSync('POSTS.json', text);
console.log(`POSTS.json now names ${urls.length} post(s) from @${EXPECTED_HANDLE}:`);
for (const url of urls) console.log(` - ${url}`);
console.log('Next: git add POSTS.json && git commit -m "Set real X post addresses" && git push');
