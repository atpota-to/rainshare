// Rainshare's kit (core/kit.js), which other sites copy in as kit/rainshare-kit.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as kit from '../core/kit.js';

const G = 'did:plc:abqp36iodrdpajuied3h3spq';

test('the kit links out to rainshare.dev: an ask’s page, a group’s board, and asking a group’s members', () => {
  const space = kit.boardOf(G), uri = kit.recordUri(space, 'did:plc:me', kit.SEED, '3kabc');
  const page = kit.askPage(uri);
  assert.ok(page.startsWith(kit.SITE + '/seed/s/'));
  assert.equal(Buffer.from(page.split('/').pop(), 'base64url').toString(), uri, 'the same address as the site’s own links (ui/bits.js pathOf)');
  assert.equal(kit.askPage(`at://did:plc:me/${kit.SEED}/3kabc`), `${kit.SITE}/seed/did:plc:me/3kabc`);
  assert.equal(kit.askPage('https://example.com'), null);
  assert.equal(kit.groupPage('simcluster.canopy.site'), `${kit.SITE}/group/simcluster.canopy.site`);
  assert.equal(kit.askGroupPage('simcluster.canopy.site'), `${kit.SITE}/new?group=simcluster.canopy.site`);
});

test('an ask written with the kit is the record rainshare.dev writes, for the group', () => {
  const rec = kit.records.seed({ title: '  Fix the room grid ', spec: 'Overlaps on phones.', group: G });
  assert.equal(rec.$type, kit.SEED); assert.equal(rec.title, 'Fix the room grid');
  assert.deepEqual(rec.audience, { $type: kit.SEED + '#group', group: G });
  assert.throws(() => kit.records.seed({ title: '' }), /Give it a title/);
  const sq = { uri: kit.recordUri(kit.boardOf(G), 'did:plc:me', kit.SEED, '3kabc'), cid: 'bafyx' };
  assert.deepEqual(kit.records.comment({ seed: sq, text: 'On it' }).seed, sq);
  assert.throws(() => kit.records.delivery({ seed: sq, url: 'javascript:alert(1)' }), /link to your pull request/);
});

test('the built kit is there, and says the same version', () => {
  const built = new URL('../kit/rainshare-kit.js', import.meta.url);
  assert.ok(existsSync(built), 'npm run build:kit');
  assert.match(readFileSync(built, 'utf8'), new RegExp(`KIT_VERSION = "${kit.KIT_VERSION}"`));
});
