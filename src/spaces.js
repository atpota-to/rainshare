// Private seeds: a group's Rainshare space, from the browser, as the signed-in person.
//
//   reading   every member's records in the space. The group's host keeps the list of who has
//             written there (the writer set) and decides who may read; each member's records come
//             from their own server. The first read of a repo pulls all of it, checked against its
//             latest commit, and each read after that only what changed.
//   writing   your own records into the space, on your own server
//   host      the group host's methods (your groups, a group as you see it), with service auth
//             your own server signs for the host's `#atgrp` service
//
// The space work is @atproto/lex-space's: it asks your server for a delegation token, trades it at
// the group's host for a space credential, signs each read with it, and checks what comes back.
// It's loaded only when someone opens a group's board, so nobody else downloads it. There's no
// live stream of a space to a browser yet, so the board asks again each time it's drawn
// (../core/source.js keeps what it read for a short while).
//
// Written December 2026 against the Spaces public beta and the Atmosphere Groups draft, both of
// which may still change. ../core/spaces.js has the addresses, and what the group has taken out.
import { GROUP_HOST, BOARD } from '../core/ns.js';
import { authorityOf, recordUri } from '../core/spaces.js';
import { HOST_AUD } from './scope.js';

/** An error with a name the screens can say something plain about. */
export class SpaceError extends Error {
  constructor(name, message, cause){ super(message || name); this.name = name; this.cause = cause; }
}

/* ---------- what went wrong, in words ---------- */
const NOT_ALLOWED = new Set(['NotAuthorized', 'Forbidden', 'AccountNotAuthorized', 'NotAllowed', 'UserNotAuthorized', 'CredentialRevoked', 'NotAMember']);
const SCOPE = /ScopeMissing|InsufficientScope|invalid_scope/i;
const codeOf = e => ({ error: typeof e?.error === 'string' ? e.error : typeof e?.body?.error === 'string' ? e.body.error : '', status: typeof e?.status === 'number' ? e.status : 0 });
/** A failure from the space library, your server or the group's host, as a SpaceError. */
export function explain(e){
  if (e instanceof SpaceError) return e;
  const { error, status } = codeOf(e), said = `${error} ${e?.message || ''}`;
  if (error === 'SpaceNotFound' || error === 'SpaceDeleted') return new SpaceError('NoBoard', 'This group doesn’t have Rainshare yet.', e);
  if (NOT_ALLOWED.has(error)) return new SpaceError('NotMember', 'Only the group’s members can open this.', e);
  if (error === 'AppNotAuthorized') return new SpaceError('AppNotAllowed', 'The group doesn’t let Rainshare into its space.', e);
  if (SCOPE.test(said) || e?.name === 'ScopeMissingError') return new SpaceError('Denied', 'Your sign-in doesn’t include your groups yet.', e);
  if (error === 'MethodNotImplemented' || /XRPCNotSupported|NotImplemented/.test(error) || status === 501) return new SpaceError('NoSpaces', 'Your account’s server doesn’t do spaces yet.', e);
  if (error === 'BadJwtAudience') return new SpaceError('VersionSkew', 'Your account’s server and the group’s host are on different versions of spaces.', e);
  if (status === 429) return new SpaceError('TooMany', 'Your server says you’ve written a lot just now. Wait a little and try again.', e);
  return new SpaceError(error || 'SpaceFailed', 'The group’s space didn’t answer just now.', e);
}

/* ---------- the library, loaded when it's needed ---------- */
let libP = null;
const lib = () => {
  libP ??= Promise.all([import('@atproto/lex-space'), import('@atproto/lex-schema')]).then(([space, schema]) => ({
    SpaceClient: space.SpaceClient,
    // The space type, with no collections of its own: Rainshare checks each record itself
    // (../core/records.js), and writes with the library's plain record methods.
    board: schema.l.space('literal:self', BOARD, [])
  }));
  libP.catch(() => { libP = null; });
  return libP;
};

/* ---------- record keys ---------- */
// A TID (https://atproto.com/specs/tid): the time in microseconds and a random clock id, in
// sortable base32. Made here, so a record's address is known before it's sent.
const S32 = '234567abcdefghijklmnopqrstuvwxyz';
const CLOCK = BigInt(Math.floor(Math.random() * 1024));
let lastMicros = 0;
export function tid(now = Date.now()){
  let micros = now * 1000;
  if (micros <= lastMicros) micros = lastMicros + 1;
  lastMicros = micros;
  let n = (BigInt(micros) << 10n) | CLOCK, out = '';
  for (let i = 0; i < 13; i++) { out = S32[Number(n & 31n)] + out; n >>= 5n; }
  return out;
}

/* ---------- one space, as one person reads it ---------- */
// Kept per person and space: the client (which holds the space credential and renews it), and
// what's been read so far, so the next read pulls only the repos that changed, and only their
// changes.
const open = new Map();
const keyOf = (repo, collection, rkey) => `${repo} ${collection} ${rkey}`;
async function stateFor(session, space){
  const id = session.did + ' ' + space;
  let s = open.get(id);
  if (!s) {
    s = (async () => {
      const { SpaceClient, board } = await lib();
      const agent = { did: session.did, fetchHandler: (path, init) => session.fetchHandler(path, init) };
      return { client: SpaceClient.openSpace(board, space, { agent }), recs: new Map(), cids: new Map(), heads: new Map(), writers: new Set(), retry: new Set(), cursor: undefined, running: null };
    })();
    open.set(id, s);
    s.catch(() => { if (open.get(id) === s) open.delete(id); });
  }
  return s;
}
/** Forget every space read and every credential held, for when someone signs out. */
export const forgetCredentials = () => { open.clear(); tokens.clear(); };

const LANES = 4;
async function lanes(items, work){
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(LANES, items.length) }, async () => { while (next < items.length) await work(items[next++]); }));
}
function replace(s, repo, records){
  for (const k of [...s.recs.keys()]) if (k.startsWith(repo + ' ')) { s.recs.delete(k); s.cids.delete(k); }
  for (const r of records) { const k = keyOf(repo, r.collection, r.rkey); s.recs.set(k, { repo, collection: r.collection, rkey: r.rkey, value: r.record, cid: String(r.cid) }); s.cids.set(k, r.cid); }
}
async function pull(s, repo){
  const head = s.heads.get(repo), lookup = (collection, rkey) => s.cids.get(keyOf(repo, collection, rkey)) ?? null;
  const got = await s.client.pullRepo(head ? { repo, head, lookup } : { repo, lookup });
  if (got.type === 'changes') {
    for (const c of got.changes) {
      const k = keyOf(repo, c.collection, c.rkey);
      if (c.cid && c.record) { s.recs.set(k, { repo, collection: c.collection, rkey: c.rkey, value: c.record, cid: String(c.cid) }); s.cids.set(k, c.cid); }
      else { s.recs.delete(k); s.cids.delete(k); }
    }
    s.heads.set(repo, got.head);
  } else if (got.type === 'snapshot') { replace(s, repo, got.records); s.heads.set(repo, got.head); }
  else { replace(s, repo, []); s.heads.delete(repo); }
}
// Ask which repos changed since last time, and pull those. One member's server being down holds up
// nobody else's records: theirs is tried again next time.
async function sync(s){
  const dirty = new Set(s.retry);
  let top = s.cursor;
  for await (const w of s.client.writers(s.cursor ? { cursor: s.cursor } : {})) {
    if (!top || w.spaceRev > top) top = w.spaceRev;
    if (w.$type === 'com.atproto.space.defs#repoRemoved') { replace(s, w.repo, []); s.heads.delete(w.repo); s.writers.delete(w.repo); s.retry.delete(w.repo); dirty.delete(w.repo); }
    else { s.writers.add(w.repo); if (s.heads.get(w.repo)?.rev !== w.repoRev) dirty.add(w.repo); }
  }
  await lanes([...dirty], repo => pull(s, repo).then(() => { s.retry.delete(repo); }, e => { console.warn('rainshare space pull', repo, e); s.retry.add(repo); }));
  s.cursor = top;
}

/**
 * Every record in a space, across every member who has written there, each from their own server:
 * { writers, records: [{ repo, collection, rkey, cid, value, uri }] }. `collections` narrows it.
 * (The group's labels come too, whatever `collections` says: ../core/spaces.js reads them.)
 */
export async function readSpace(session, space, collections){
  try {
    const s = await stateFor(session, space);
    // Two reads at once share one sync.
    s.running ??= sync(s).finally(() => { s.running = null; });
    await s.running;
    const want = collections ? new Set([...collections, 'com.atproto.label.record']) : null;
    const records = [...s.recs.values()].filter(r => !want || want.has(r.collection)).map(r => ({ ...r, uri: recordUri(space, r.repo, r.collection, r.rkey) }));
    return { writers: [...s.writers], records };
  } catch (e) { throw explain(e); }
}

/* ---------- your own records in a group's space (on your own server) ---------- */
// Records go as plain JSON: the library checks each value is one, and a field left undefined isn't.
const plain = (collection, record) => JSON.parse(JSON.stringify({ ...record, $type: collection }));
async function writing(session, space, collection, rkey, write){
  try {
    const s = await stateFor(session, space), value = plain(collection, write.record);
    const res = await write.send(s.client, value);
    const cid = res?.body?.cid || null;
    // What's written is part of what this person has read, until the next read says otherwise.
    const k = keyOf(session.did, collection, rkey);
    if (write.del) s.recs.delete(k); else s.recs.set(k, { repo: session.did, collection, rkey, value, cid });
    return { uri: recordUri(space, session.did, collection, rkey), cid };
  } catch (e) { throw explain(e); }
}
export const createOwn = (session, space, collection, record) => { const rkey = tid(); return writing(session, space, collection, rkey, { record, send: (c, v) => c.createRecord(v, rkey, { validate: false }) }); };
export const putOwn = (session, space, collection, rkey, record) => writing(session, space, collection, rkey, { record, send: (c, v) => c.putRecord(v, rkey, { validate: false }) });
export const deleteOwn = (session, space, collection, rkey) => writing(session, space, collection, rkey, { record: {}, del: true, send: c => c.deleteRecord(collection, rkey) });

/* ---------- the group host's methods ---------- */
// Service auth: a token your own server signs, good for a few minutes, for one method and for the
// host's `#atgrp` service. Kept per method until it's nearly run out.
const tokens = new Map();
const LIFETIME = 300, MARGIN = 30e3;
async function serviceAuth(session, lxm){
  const id = session.did + ' ' + lxm, held = tokens.get(id);
  if (held && held.until - MARGIN > Date.now()) return held.token;
  const exp = Math.floor(Date.now() / 1000) + LIFETIME;
  const r = await session.fetchHandler(`/xrpc/com.atproto.server.getServiceAuth?${new URLSearchParams({ aud: HOST_AUD, lxm, exp: String(exp) })}`);
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw explain({ error: body.error, status: r.status, message: body.message });
  tokens.set(id, { token: body.token, until: exp * 1000 });
  return body.token;
}
const STALE = new Set(['JwtExpired', 'ExpiredToken', 'BadJwtSignature']);
/** A method of the group host (`org.atgrp.…`), as the signed-in person. */
export async function callHost(session, lxm, { params } = {}){
  const url = new URL(`${GROUP_HOST.origin}/xrpc/${lxm}`);
  for (const [k, v] of Object.entries(params || {})) if (v != null) url.searchParams.set(k, String(v));
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: { accept: 'application/json', authorization: 'Bearer ' + await serviceAuth(session, lxm) } });
    const body = await res.json().catch(() => ({}));
    if (res.ok) return body;
    if (res.status === 401 && STALE.has(body.error) && !tries) { tokens.delete(session.did + ' ' + lxm); continue; }
    throw explain({ error: body.error, status: res.status, message: body.message });
  }
}

export { authorityOf };
