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

// The asking form's lists, with GitHub's and a server's answers stood in for.
function answering(routes){
  const asked = [], was = globalThis.fetch;
  globalThis.fetch = async url => {
    asked.push(String(url));
    const hit = Object.entries(routes).find(([k]) => String(url).includes(k));
    if (!hit) return new Response('{}', { status: 404 });
    return new Response(JSON.stringify(hit[1]), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return { asked, restore: () => { globalThis.fetch = was; } };
}

test('the kit lists someone’s own GitHub repos, newest pushed first, without forks or archived ones', async () => {
  const net = answering({ '/users/kai/repos': [
    { full_name: 'kai/garden', description: 'A site', fork: false, archived: false },
    { full_name: 'kai/fork-of-x', fork: true, archived: false },
    { full_name: 'kai/old', fork: false, archived: true },
    { full_name: 'not a repo', fork: false }
  ] });
  try {
    assert.deepEqual(await kit.githubRepos('kai'), [{ name: 'kai/garden', url: 'https://github.com/kai/garden', description: 'A site' }]);
    assert.match(net.asked[0], /users\/kai\/repos\?type=owner&sort=pushed/);
    assert.deepEqual(await kit.githubRepos('not a login!'), [], 'nothing is asked for a name GitHub couldn’t have');
    assert.equal(net.asked.length, 1);
  } finally { net.restore(); }
});

test('the kit lists a GitHub repo’s open issues, leaving pull requests out, and makes the same subjects as a pasted link', async () => {
  const net = answering({ '/repos/kai/garden/issues': [
    { number: 12, title: 'Dark mode', body: 'Please', created_at: '2026-12-01T00:00:00Z' },
    { number: 13, title: 'A pull request', pull_request: {} }
  ] });
  try {
    const issues = await kit.githubIssues('kai/garden');
    assert.deepEqual(issues, [{ number: 12, title: 'Dark mode', body: 'Please', url: 'https://github.com/kai/garden/issues/12', createdAt: '2026-12-01T00:00:00Z' }]);
    assert.deepEqual(kit.githubIssueSubject('kai/garden', issues[0]), kit.parseSubject(issues[0].url));
    assert.deepEqual(kit.githubRepoSubject({ name: 'kai/garden' }), kit.parseSubject('https://github.com/kai/garden'));
    assert.deepEqual(await kit.githubIssues('../evil'), []);
  } finally { net.restore(); }
});

test('the kit reads the GitHub username someone gave Rainshare, and nothing else', async () => {
  const did = 'did:plc:kaikaikaikaikaikaikaikaik';
  const net = answering({
    [`plc.directory/${did}`]: { id: did, service: [{ id: '#atproto_pds', type: 'AtprotoPersonalDataServer', serviceEndpoint: 'https://pds.example' }] },
    'pds.example/xrpc/com.atproto.repo.getRecord': { uri: `at://${did}/${kit.PREFERENCES}/self`, cid: 'bafy', value: { $type: kit.PREFERENCES, github: 'kai' } }
  });
  try { assert.equal(await kit.githubLoginOf(did), 'kai'); } finally { net.restore(); }
  const none = answering({});
  try { assert.equal(await kit.githubLoginOf('did:plc:nobodynobodynobodynobody'), null); } finally { none.restore(); }
});

test('a picked Tangled or knotless repo is the subject rainshare.dev’s form makes', () => {
  const t = { url: 'https://tangled.org/kai.example/garden', repoDid: 'did:plc:repo' };
  assert.deepEqual(kit.tangledRepoSubject(t), { $type: kit.SEED + '#repo', url: t.url, forge: 'tangled', repoDid: 'did:plc:repo', name: 'kai.example/garden' });
  assert.deepEqual(kit.tangledIssueSubject('did:plc:repo', { uri: 'at://did:plc:repo/org.tangled.track.ticket/1', cid: 'bafy' }, t.url),
    { $type: kit.SEED + '#tangledIssue', uri: 'at://did:plc:repo/org.tangled.track.ticket/1', cid: 'bafy', repo: 'did:plc:repo', repoUrl: t.url });
  assert.deepEqual(kit.knotlessRepoSubject({ url: 'https://knotless.dev/kai.example/tally' }), { $type: kit.SEED + '#repo', url: 'https://knotless.dev/kai.example/tally', forge: 'knotless', name: 'kai.example/tally' });
});
