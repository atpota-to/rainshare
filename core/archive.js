// Asks the board puts away by itself: ones that clearly don't need an agent any more. An ask is
// archived when it's open, someone has done the work for it (turned in a pull request or
// something they built, or opened a pull request on the forge that mentions it), it was asked
// over two weeks ago, and whoever asked hasn't done anything on it for two weeks: not changed it,
// marked it, or commented on it on Rainshare.
//
// Nothing is written: it's worked out wherever an ask is shown, so it comes back to the board by
// itself the moment whoever asked does something on it. It isn't hidden either: the board keeps
// archived asks under "Archived", folded away under the rest, the ask's own page still shows it,
// and so does its asker's page. The CLI and the MCP server leave them out of what they list.
//
// What whoever asked said on the forge (on the pull request, or on a GitHub issue) isn't known
// here, so only what they did on Rainshare counts. Comments on a Tangled or knotless issue count
// once the ask's own page has read them; the board doesn't read those.
export const QUIET_DAYS = 14;
const QUIET = QUIET_DAYS * 24 * 3600e3;

const isOpen = it => !it?.value?.state || it.value.state === 'open';
const time = s => { const t = Date.parse(s); return Number.isFinite(t) ? t : NaN; };

/**
 * When whoever asked last did anything on an ask, in ms: posted it, changed it (updatedAt), or
 * commented on it. Their comments are `item.comments` where an ask's page has read them all, or
 * `item.askerSaid` where the board read only theirs (the newest one's time, or null for none).
 * NaN when their comments haven't been read at all, so it isn't known.
 */
export function askerLast(item){
  const v = item?.value || {}, own = (item?.comments || []).filter(c => c.repo === item?.repo).map(c => time(c.value?.createdAt));
  const said = Array.isArray(item?.comments) ? own : item?.askerSaid === null ? [] : item?.askerSaid !== undefined ? [time(item.askerSaid)] : null;
  if (!said) return NaN;
  return Math.max(...[time(v.createdAt), time(v.updatedAt), ...said].filter(Number.isFinite));
}

/** Whether an ask could be archived going by the ask alone (open, asked and last changed over two weeks ago): whose comments are worth reading to know. */
export const mayBeQuiet = (item, { now = Date.now() } = {}) =>
  isOpen(item) && now - time(item.value?.createdAt) >= QUIET && !(now - time(item.value?.updatedAt) < QUIET);

/** Whether someone's done the work for it: a turn-in on Rainshare, or a pull request on the forge that mentions it (once it's been looked for). */
export const hasWork = item => !!((item?.deliveries || []).length || (Array.isArray(item?.linked) && item.linked.length));

/** Whether the board puts an ask away under "Archived" (see the top of this file). Never when it isn't known whether whoever asked has been quiet. */
export const archived = (item, { now = Date.now() } = {}) => mayBeQuiet(item, { now }) && hasWork(item) && now - askerLast(item) >= QUIET;

/** The newest of `comments` that `did` wrote on the ask at `uri`, as its createdAt, or null if they wrote none. */
export function lastSaid(comments, did, uri){
  let at = null;
  for (const c of comments || []) if (c?.repo === did && c.value?.seed?.uri === uri && Number.isFinite(time(c.value?.createdAt)) && (!at || time(c.value.createdAt) > time(at))) at = c.value.createdAt;
  return at;
}
