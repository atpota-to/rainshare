// A group's Rainshare: where it lives, the addresses of what's in it, and what the group has
// taken out of it. Plain, with no requests, so the site, the tests and anyone reading a group's
// board share it.
//
// A group is an Atmosphere Group (https://atmospheregroups.org/spec/): an account whose host keeps
// spaces under it and decides who may read each one. A group's Rainshare is one space of type
// dev.rainshare.board (BOARD in ./ns.js), keyed `self`, which an admin of the group adds once,
// readable and writable by its members:
//
//   at:space/<the group's DID>/dev.rainshare.board/self
//
// Each member's seeds, takes, deliveries, comments and profile are records in their own repo,
// inside that space, on their own server. A record's address is the space's, then the repo,
// collection and key:
//
//   at:space/<group>/dev.rainshare.board/self/<member's DID>/dev.rainshare.seed/<key>
import { BOARD } from './ns.js';

export const SPACE_KEY = 'self';
/** A group's Rainshare space, by the group's DID. */
export const boardOf = group => `at:space/${group}/${BOARD}/${SPACE_KEY}`;

const DID = 'did:[a-z0-9]+:[A-Za-z0-9._:%-]+', NSID = '[a-zA-Z][a-zA-Z0-9.-]*[a-zA-Z0-9]', KEY = '[A-Za-z0-9._:~-]{1,512}';
const SPACE = new RegExp(`^at:space/(${DID})/(${NSID})/(${KEY})$`);
const IN_SPACE = new RegExp(`^(at:space/${DID}/${NSID}/${KEY})/(${DID})/(${NSID})/(${KEY})$`);
const okKey = k => k !== '.' && k !== '..';

/** A space's address, taken apart: { authority, type, skey }, or null if it isn't one. */
export function parseSpace(s){
  const m = String(s ?? '').match(SPACE);
  return m && okKey(m[3]) ? { authority: m[1], type: m[2], skey: m[3] } : null;
}
/** The DID a space belongs to (the group's), or '' if it isn't a space's address. */
export const authorityOf = space => parseSpace(space)?.authority || '';
/** Whether `space` is a group's Rainshare. */
export const isBoard = space => { const p = parseSpace(space); return !!p && p.type === BOARD && p.skey === SPACE_KEY; };
/** A record's address inside a space. */
export const recordUri = (space, repo, collection, rkey) => `${space}/${repo}/${collection}/${rkey}`;
/** A record's address inside a space, taken apart: { space, repo, collection, rkey }, or null for any other address. */
export function splitSpaceUri(uri){
  const m = String(uri ?? '').match(IN_SPACE);
  return m && okKey(m[4]) && parseSpace(m[1]) ? { space: m[1], repo: m[2], collection: m[3], rkey: m[4] } : null;
}

// The group moderates its own space with labels: com.atproto.label.record records the group's
// account writes in its own repo, in the same space as what they label. A label of `!takedown` or
// `!hide` takes something out. Only the group's own count (anyone can write a record that looks
// like a label into their own repo), and there's no standard yet for taking one back short of
// the group deleting it.
export const LABEL = 'com.atproto.label.record';
const REMOVES = new Set(['!takedown', '!hide']);
/** The addresses (records, or a member's whole account by DID) the group has taken out of its space. */
export function takenOut(records, group){
  const out = new Set();
  for (const r of records || []) {
    if (r?.repo !== group || r.collection !== LABEL) continue;
    const v = r.value;
    if (v && typeof v === 'object' && typeof v.uri === 'string' && typeof v.val === 'string' && REMOVES.has(v.val) && !v.neg) out.add(v.uri);
  }
  return out;
}
/** Whether the group has taken this record (or everything its author wrote) out. */
export const isTakenOut = (out, uri, repo) => !!out && (out.has(uri) || out.has(repo));

// Your groups, as the group host answers. canopy.site's own method for them (not the spec's) gives
// { groups: [{ did, handle, displayName, roles }] }, and its view of one group gives { group: {
// did, handle, displayName, memberCount, viewer: { member, actions } }, spaces? }. Both are read
// for what's there and the right shape, and the rest is left out.
const str = (v, max = 640) => typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null;
const isDidStr = v => typeof v === 'string' && new RegExp(`^${DID}$`).test(v);
/** The groups in the host's answer: [{ did, handle, name }]. */
export function groupsFrom(answer){
  const list = Array.isArray(answer?.groups) ? answer.groups : [];
  const out = new Map();
  for (const raw of list) {
    const g = raw?.group && typeof raw.group === 'object' ? { ...raw.group, ...raw } : raw;
    if (!g || !isDidStr(g.did) || out.has(g.did)) continue;
    const handle = str(g.handle, 253);
    out.set(g.did, { did: g.did, handle, name: str(g.displayName) || handle || g.did, memberCount: Number.isSafeInteger(g.memberCount) ? g.memberCount : null });
  }
  return [...out.values()];
}
/**
 * What one group's view says about you and its Rainshare: { member, canAdd, space, name, handle }.
 * `space` is its Rainshare's address when the view lists its spaces and one is a board, null when
 * it lists them and none is, and undefined when it doesn't say (then it's found out by reading).
 */
export function standingFrom(answer, did){
  const g = answer?.group && typeof answer.group === 'object' ? answer.group : {};
  const viewer = g.viewer && typeof g.viewer === 'object' ? g.viewer : {};
  const spaces = Array.isArray(answer?.spaces) ? answer.spaces : null;
  const listed = spaces ? spaces.map(s => typeof s === 'string' ? s : s?.uri).find(u => isBoard(u) && authorityOf(u) === did) : undefined;
  return {
    member: viewer.member === true,
    canAdd: Array.isArray(viewer.actions) && viewer.actions.includes('space.create'),
    space: spaces ? listed || null : undefined,
    name: str(g.displayName) || str(g.handle, 253) || null,
    handle: str(g.handle, 253),
    memberCount: Number.isSafeInteger(g.memberCount) ? g.memberCount : null
  };
}

/** What an admin does to add Rainshare to their group, in the group host's console: said where it's missing. */
export const ADD_BOARD = { type: BOARD, skey: SPACE_KEY, grants: [{ role: 'member', read: true, write: true }, { role: 'admin', read: true, write: true }], publicRead: false };
