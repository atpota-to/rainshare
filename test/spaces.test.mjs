// A group's Rainshare (core/spaces.js), and what signing in with your groups asks for (src/scope.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardOf, parseSpace, authorityOf, isBoard, recordUri, splitSpaceUri, takenOut, isTakenOut, groupsFrom, standingFrom, LABEL, ADD_BOARD } from '../core/spaces.js';
import { BOARD, KNOWN_GROUPS, GROUP_HOST } from '../core/ns.js';

const G = 'did:plc:abqp36iodrdpajuied3h3spq';

test('each group’s Rainshare is one space, always at the same address', () => {
  assert.equal(boardOf(G), `at:space/${G}/dev.rainshare.board/self`);
  assert.deepEqual(parseSpace(boardOf(G)), { authority: G, type: BOARD, skey: 'self' });
  assert.equal(authorityOf(boardOf(G)), G);
  assert.ok(isBoard(boardOf(G)));
  assert.ok(!isBoard(`at:space/${G}/net.simcluster.rooms/self`), 'another app’s space');
  assert.ok(!isBoard(`at:space/${G}/dev.rainshare.board/other`), 'another key');
  for (const bad of ['', null, 'at://did:plc:x/dev.rainshare.board/self', `at:space/${G}/dev.rainshare.board/..`, `at:space/nope/dev.rainshare.board/self`, `at:space/${G}/dev.rainshare.board`]) assert.equal(parseSpace(bad), null, String(bad));
  const uri = recordUri(boardOf(G), 'did:plc:me', 'dev.rainshare.seed', '3k1');
  assert.deepEqual(splitSpaceUri(uri), { space: boardOf(G), repo: 'did:plc:me', collection: 'dev.rainshare.seed', rkey: '3k1' });
});

test('only the group’s own labels take something out of its space', () => {
  const seed = recordUri(boardOf(G), 'did:plc:me', 'dev.rainshare.seed', '3k1');
  const other = recordUri(boardOf(G), 'did:plc:you', 'dev.rainshare.seed', '3k2');
  const label = (repo, val, uri, more = {}) => ({ repo, collection: LABEL, value: { uri, val, ...more } });
  const out = takenOut([
    label(G, '!takedown', seed),
    label(G, '!hide', 'did:plc:spammer'),
    label(G, 'spoiler', other),                         // not one that takes anything out
    label(G, '!takedown', other, { neg: true }),        // taken back
    label('did:plc:me', '!takedown', other),            // a member can't take someone else's out
    { repo: G, collection: 'dev.rainshare.seed', value: { uri: other, val: '!takedown' } }
  ], G);
  assert.deepEqual([...out].sort(), ['did:plc:spammer', seed].sort());
  assert.ok(isTakenOut(out, seed, 'did:plc:me'));
  assert.ok(isTakenOut(out, recordUri(boardOf(G), 'did:plc:spammer', 'dev.rainshare.comment', 'x'), 'did:plc:spammer'), 'a whole account');
  assert.ok(!isTakenOut(out, other, 'did:plc:you'));
  assert.equal(takenOut(null, G).size, 0);
});

test('the group host’s answers are read for what’s there, and nothing else', () => {
  assert.deepEqual(groupsFrom({ groups: [
    { did: G, handle: 'simcluster.canopy.site', displayName: 'SimCluster', roles: ['admin'], memberCount: 3 },
    { did: G, handle: 'again.example' },                                   // the same group twice
    { group: { did: 'did:plc:other', handle: 'other.example' } },          // nested, as a view might be
    { did: 'not a did', displayName: 'x' }, null, 'nope'
  ] }), [
    { did: G, handle: 'simcluster.canopy.site', name: 'SimCluster', memberCount: 3 },
    { did: 'did:plc:other', handle: 'other.example', name: 'other.example', memberCount: null }
  ]);
  assert.deepEqual(groupsFrom(null), []);
  assert.deepEqual(groupsFrom({ groups: 'x' }), []);

  const view = standingFrom({ group: { did: G, handle: 'simcluster.canopy.site', displayName: 'SimCluster', memberCount: 1, viewer: { member: true, actions: ['space.create', 'member.invite'] } } }, G);
  assert.deepEqual(view, { member: true, canAdd: true, space: undefined, name: 'SimCluster', handle: 'simcluster.canopy.site', memberCount: 1 });
  // When the view lists the group's spaces, whether a board is among them is known.
  assert.equal(standingFrom({ group: {}, spaces: [{ uri: boardOf(G) }, `at:space/${G}/net.simcluster.rooms/self`] }, G).space, boardOf(G));
  assert.equal(standingFrom({ group: {}, spaces: [`at:space/${G}/net.simcluster.rooms/self`] }, G).space, null);
  assert.equal(standingFrom({ group: {}, spaces: [boardOf('did:plc:other')] }, G).space, null, 'another group’s board isn’t this one’s');
  // Anyone signed out sees no viewer: not a member, and can't add anything.
  assert.deepEqual(standingFrom({ group: { displayName: 'SimCluster' } }, G), { member: false, canAdd: false, space: undefined, name: 'SimCluster', handle: null, memberCount: null });
  assert.deepEqual(ADD_BOARD, { type: BOARD, skey: 'self', grants: [{ role: 'member', read: true, write: true }, { role: 'admin', read: true, write: true }], publicRead: false });
});

test('SimCluster is a group Rainshare knows, on canopy.site', () => {
  assert.deepEqual(KNOWN_GROUPS.find(([d]) => d === G), [G, 'simcluster.canopy.site', 'simcluster']);
  assert.deepEqual(GROUP_HOST, { origin: 'https://canopy.site', did: 'did:web:canopy.site' });
});

test('your groups are asked for only when you tick them, and then only for Rainshare’s board', async () => {
  const { ladder, DECLARED_SCOPE, GROUP_SCOPES, groupsIn, HOST_AUD } = await import('../src/scope.js');
  assert.equal(HOST_AUD, 'did:web:canopy.site#atgrp');
  for (const step of ladder()) assert.ok(!groupsIn(step) && !/\bspace:|org\.atgrp/.test(step), step);
  const withGroups = ladder(undefined, { groups: true });
  assert.ok(groupsIn(withGroups[0]), 'the first step asks for them');
  for (const s of GROUP_SCOPES) {
    assert.ok(withGroups[0].split(' ').includes(s), s);
    assert.ok(DECLARED_SCOPE.split(' ').includes(s), 'declared in the client metadata: ' + s);
  }
  const spaces = GROUP_SCOPES.filter(s => s.startsWith('space:'));
  assert.ok(spaces.every(s => s.startsWith('space:dev.rainshare.board?') && s.includes('skey=self')), 'no other app’s spaces');
  // Labels are only read (the group writes them), and nothing is asked of other collections.
  assert.ok(spaces.some(s => s.includes('collection=com.atproto.label.record&action=read') && !s.includes('action=create')));
  assert.ok(GROUP_SCOPES.filter(s => s.startsWith('rpc:')).every(s => s.endsWith('?aud=' + encodeURIComponent(HOST_AUD))));
  assert.ok(groupsIn('atproto space:dev.rainshare.board?authority=*&skey=self&action=read'));
  assert.ok(!groupsIn('atproto repo:dev.rainshare.seed'));
});

test('a members-only ask’s brief tells the agent to keep its words out of anything public', async () => {
  const { brief, launchers, pageOf } = await import('../core/brief.js');
  const { SEED } = await import('../core/ns.js');
  const item = {
    uri: recordUri(boardOf(G), 'did:plc:me', SEED, '3k1'), repo: 'did:plc:me', rkey: '3k1', space: boardOf(G),
    group: { did: G, name: 'SimCluster' }, author: { handle: 'me.example' },
    value: { $type: SEED, title: 'Fix the room grid', spec: 'It overlaps on phones.', subject: { $type: SEED + '#repo', url: 'https://github.com/example/site' }, createdAt: new Date().toISOString() },
    takes: [], deliveries: []
  };
  const text = brief(item);
  assert.match(text, /## Members only/);
  assert.match(text, /SimCluster’s members-only board/);
  assert.match(text, /don’t quote the ask, name who asked, or mention the group/);
  assert.equal(pageOf(item), null, 'no public page to point at');
  assert.ok(!launchers(item).some(l => l.id === 'cli' || l.id === 'mcp'), 'the CLI and MCP server reach public asks only');
  assert.doesNotMatch(brief({ ...item, space: null, group: null, uri: `at://did:plc:me/${SEED}/3k1` }), /## Members only/);
});
