// Asks the board archives by itself (core/archive.js): open, with work for them, asked over two
// weeks ago, and nothing from whoever asked on them for two weeks. And the places that use it:
// the CLI and MCP server leave them out, and the example board has one to show.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { archived, askerLast, mayBeQuiet, hasWork, lastSaid, QUIET_DAYS } from '../core/archive.js';
import { createDemoSource } from '../core/demo.js';

const DAY = 864e5, now = Date.parse('2026-12-17T12:00:00Z'), ago = d => new Date(now - d * DAY).toISOString();
const ASKER = 'did:plc:juniper', KAI = 'did:plc:kai', URI = `at://${ASKER}/dev.rainshare.seed/3kaskaskask2`;
const pull = { uri: `at://${KAI}/dev.rainshare.delivery/1`, repo: KAI, value: { url: 'https://github.com/j/app/pull/6', createdAt: ago(19) } };
// Asked 26 days ago, with Kai's pull request, and Juniper's comments read: she's written none.
const ask = (extra = {}, value = {}) => ({ uri: URI, repo: ASKER, value: { title: 'Keyboard shortcuts', createdAt: ago(26), ...value }, deliveries: [pull], askerSaid: null, ...extra });
const comment = (by, d, on = URI) => ({ uri: `at://${by}/dev.rainshare.comment/${d}`, repo: by, value: { seed: { uri: on }, text: 'hi', createdAt: ago(d) } });

test('an open ask with work turned in, asked over two weeks ago and left alone by whoever asked since, is archived', () => {
  assert.equal(QUIET_DAYS, 14);
  assert.equal(archived(ask(), { now }), true);
  // A pull request on the forge that mentions it counts as much as one turned in here.
  assert.equal(archived(ask({ deliveries: [], linked: [{ url: 'https://github.com/j/app/pull/7', state: 'open' }] }), { now }), true);
  // Just over the line, and just under it.
  assert.equal(archived(ask({}, { createdAt: ago(14) }), { now }), true);
  assert.equal(archived(ask({}, { createdAt: new Date(now - 14 * DAY + 60e3).toISOString() }), { now }), false);
});

test('anything from whoever asked in the last two weeks keeps it on the board', () => {
  // They changed it.
  assert.equal(archived(ask({}, { updatedAt: ago(3) }), { now }), false);
  // They commented on it: the board read only theirs (askerSaid), or its page read them all.
  assert.equal(archived(ask({ askerSaid: ago(3) }), { now }), false);
  assert.equal(archived(ask({ askerSaid: undefined, comments: [comment(ASKER, 3)] }), { now }), false);
  // Someone else's comment isn't theirs, and an old one of theirs is too old.
  assert.equal(archived(ask({ askerSaid: undefined, comments: [comment(KAI, 1), comment(ASKER, 20)] }), { now }), true);
  assert.equal(archived(ask({ askerSaid: ago(20) }), { now }), true);
  assert.equal(askerLast(ask({ askerSaid: ago(20) }, { updatedAt: ago(16) })), now - 16 * DAY);
});

test('it isn’t archived without work for it, once it’s done or closed, or when nobody knows whether they’ve been quiet', () => {
  assert.equal(archived(ask({ deliveries: [] }), { now }), false, 'nothing turned in');
  assert.equal(archived(ask({ deliveries: [], linked: [] }), { now }), false, 'and the forge found nothing');
  assert.equal(archived(ask({ deliveries: [], linked: null }), { now }), false, 'or wasn’t asked');
  assert.equal(archived(ask({}, { state: 'sprouted' }), { now }), false);
  assert.equal(archived(ask({}, { state: 'closed' }), { now }), false);
  // Their comments weren't read (the board couldn't reach their server): it stays out of the archive.
  assert.equal(archived(ask({ askerSaid: undefined }), { now }), false);
  assert.ok(Number.isNaN(askerLast(ask({ askerSaid: undefined }))));
  // Nor when when it was asked isn't a date.
  assert.equal(archived(ask({}, { createdAt: 'yesterday' }), { now }), false);
  assert.equal(hasWork(ask()), true);
});

test('only asks that could be quiet are worth reading the asker’s comments for, and the newest of theirs on it is the one that counts', () => {
  assert.equal(mayBeQuiet(ask({ deliveries: [] }), { now }), true, 'whether there’s work for it is found out separately');
  assert.equal(mayBeQuiet(ask({}, { createdAt: ago(3) }), { now }), false);
  assert.equal(mayBeQuiet(ask({}, { updatedAt: ago(3) }), { now }), false);
  assert.equal(mayBeQuiet(ask({}, { state: 'closed' }), { now }), false);
  const theirs = [comment(ASKER, 20), comment(ASKER, 5), comment(ASKER, 1, 'at://elsewhere/dev.rainshare.seed/x'), comment(KAI, 0)];
  assert.equal(lastSaid(theirs, ASKER, URI), ago(5));
  assert.equal(lastSaid(theirs, KAI, 'at://nowhere'), null);
  assert.equal(lastSaid(null, ASKER, URI), null);
});

test('the CLI and MCP server leave archived asks out of what they list, and the example board has one under Archived', async () => {
  const cli = readFileSync(new URL('../cli/rainshare.mjs', import.meta.url), 'utf8');
  assert.match(cli, /open = it => \(!it\.value\?\.state \|\| it\.value\.state === 'open'\) && !it\.hidden && !archived\(it\)/);
  const store = new Map(), src = createDemoSource({ store: { get: k => store.get(k), set: (k, v) => store.set(k, v) } });
  const { items } = await src.board();
  assert.deepEqual(items.filter(it => archived(it)).map(it => it.value.title), ['Keyboard shortcuts for the flashcard app']);
});
