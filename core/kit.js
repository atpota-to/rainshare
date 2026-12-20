// Rainshare's kit: what another site needs to show a group's Rainshare board and work on it the
// way rainshare.dev does, as one file it can copy in. SimCluster's Rainshare room is the first
// (https://github.com/dame-is/simcluster). `npm run build:kit` bundles this into
// kit/rainshare-kit.js; a site keeps a copy of that and builds it again to pick up changes.
//
// It's the same code rainshare.dev runs, so an ask posted from another site, the brief its
// helpers hand their agents, and the checks run on its words all match. It makes no requests of
// its own to read or write a group's space: the site does that with its own sign-in, and hands
// the records in. (Some helpers that say where an ask stands can ask a forge about an issue;
// those aren't exported.)
import { SITE, SEED, TAKE, DELIVERY, COMMENT, PROFILE, BOARD, HANDLE, SIZES, TESTS, LEVELS, FAMILIES, STAGES, TAKE_DAYS_DEFAULT } from './ns.js';
import { seed, take, delivery, comment, strongRef } from './records.js';
import { brief } from './brief.js';
import { concerns, alarming } from './scan.js';
import { boardOf, parseSpace, splitSpaceUri, recordUri, takenOut, isTakenOut, LABEL } from './spaces.js';
import { standing } from './status.js';
import { whereText, jobAndNotes, modelsText, nounOf, whatItIs, progressOf, stateText } from './words.js';
import { parseSubject, describeSubject } from './subjects.js';
import { renderMarkdown } from './markdown.js';

/** The kit's version: the date it was last changed in a way a site would notice. */
export const KIT_VERSION = '2026-12-20';

export { SITE, SEED, TAKE, DELIVERY, COMMENT, PROFILE, BOARD, HANDLE, SIZES, TESTS, LEVELS, FAMILIES, STAGES, TAKE_DAYS_DEFAULT, LABEL };
/** Rainshare's records, as rainshare.dev writes them: each checks and trims what it's given, and throws a plain sentence if something's missing. */
export const records = { seed, take, delivery, comment, strongRef };
export { brief, concerns, alarming, standing, whereText, jobAndNotes, modelsText, nounOf, whatItIs, progressOf, stateText, parseSubject, describeSubject, renderMarkdown };
export { boardOf, parseSpace, splitSpaceUri, recordUri, takenOut, isTakenOut };

// Where things are on rainshare.dev, to link out to. A private ask's page is its record's address,
// base64url, so the link says nothing until it's opened by a member who's signed in.
const b64url = s => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
/** An ask's page on rainshare.dev, public or in a group's space. */
export const askPage = uri => {
  const inSpace = splitSpaceUri(uri);
  if (inSpace) return `${SITE}/seed/s/${b64url(uri)}`;
  const m = String(uri || '').match(/^at:\/\/([^/]+)\/dev\.rainshare\.seed\/([^/]+)$/);
  return m ? `${SITE}/seed/${m[1]}/${m[2]}` : null;
};
/** A group's board on rainshare.dev, by its handle or DID. */
export const groupPage = who => `${SITE}/group/${encodeURIComponent(who)}`;
/** Asking a group's members on rainshare.dev, with the group already picked. */
export const askGroupPage = who => `${SITE}/new?group=${encodeURIComponent(who)}`;
