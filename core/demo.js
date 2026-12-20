// An example circle: pretend friends, their profiles and seeds, for trying Rainshare
// without signing in (rainshare.dev/example; nothing in the app links to it).
// It answers the same calls as the real source (source.js); what you do is kept in this
// browser through `store`, and nothing is written anywhere.
import { wateredBy, budsOf } from './garden.js';
import { activityOf } from './activity.js';
import { writableForge } from './forgewrite.js';
import { repoPageOf, knotlessIssueSubject, knotlessPage } from './subjects.js';
import { PROFILE, SEED, TAKE, DELIVERY, COMMENT } from './ns.js';
import * as R from './records.js';
import { closeness } from './circle.js';
import { boardOf } from './spaces.js';
import { shown } from './source.js';
import { talksOn, fromForge } from './comments.js';

const ME = 'did:example:you';
const day = 864e5, ago = n => new Date(Date.now() - n).toISOString();
const sq = kind => `${SEED}#${kind}`;
const GROUP = { did: 'did:example:spineclub', handle: 'spineclub.example', name: 'Spine Club', memberCount: 14, space: boardOf('did:example:spineclub') };
// A second group of yours that has no Rainshare space yet, so asking an admin to add it has somewhere to show.
const HACKERS = { did: 'did:example:hackers', handle: 'hackers.example', name: 'Weekend Hackers', memberCount: 38, space: null, canAdd: true };
const GROUPS = { [GROUP.did]: GROUP, [HACKERS.did]: HACKERS };

const PEOPLE = {
  'did:example:juniper': { handle: 'juniper.example', displayName: 'Juniper Hale', color: '#FFB495', rel: 'mutual', known: ['did:example:kai', 'did:example:priya'],
    profile: { bio: 'Second-year CS student. Building study tools for people who learn differently.', plans: ['none'], budget: 'none', circumstances: ['student'], values: ['accessibility', 'education'], setups: [{ harness: 'other', models: ['local'], plan: 'Whatever runs on my laptop', runsOn: 'local' }] } },
  'did:example:tomas': { handle: 'tomas.example', displayName: 'Tomás Rivera', description: 'Local-first everything. I maintain tidepool.', color: '#86DFC4', rel: 'follows-you', tangled: 'mutual', known: ['did:example:priya', 'did:example:kai'], knownMore: 3,
    profile: { plans: ['copilot'], budget: 'low', circumstances: ['oss-maintainer'], values: ['local-first', 'open-source'], setups: [{ harness: 'aider', models: ['claude-haiku-5-5'], plan: 'API, pay as I go', runsOn: 'local' }] } },
  'did:example:amara': { handle: 'amara.example', displayName: 'Amara Okafor', color: '#FFD978', rel: null, known: ['did:example:sam'],
    profile: { bio: 'I keep the Eastside Food Share’s volunteer site running in my evenings.', plans: ['free'], budget: 'free', circumstances: ['nonprofit'], values: ['mutual-aid', 'civic'] } },
  'did:example:kai': { handle: 'kai.example', displayName: 'Kai Nakamura', description: 'Staff engineer. Opinions about clocks.', color: '#8E9BFF', rel: 'mutual', tangled: 'you-follow', known: ['did:example:priya', 'did:example:juniper', 'did:example:sam'], knownMore: 9,
    profile: { bio: 'Staff engineer. My plan resets on Mondays and I hate wasting it.', plans: ['claude'], budget: 'high', values: ['open-source', 'climate'], priorities: ['low-budget', 'students'], offering: ['go', 'rust', 'testing'],
      setups: [{ harness: 'claude-code', models: ['claude-opus-5-5'], plan: 'Claude Max 20x', runsOn: 'cloud' }], forecast: { level: 'downpour', models: ['claude-opus-5-5'], until: new Date(Date.now() + 3 * day).toISOString(), note: 'Send me your gnarly ones' } } },
  'did:example:priya': { handle: 'priya.example', displayName: 'Priya Shah', color: '#F5B3D6', rel: 'mutual', tangled: 'mutual', known: ['did:example:kai', 'did:example:juniper'], knownMore: 1,
    profile: { bio: 'Climate data nerd, between jobs and building in public.', plans: ['none'], budget: 'none', circumstances: ['between-jobs'], values: ['climate', 'open-source'] } },
  'did:example:mo': { handle: 'mo.example', displayName: 'Mo Adeyemi', color: '#C3B8FF', rel: 'group', known: [],
    profile: { bio: 'Spine Club’s unofficial web person. Learning as I go!', plans: ['free'], budget: 'free', circumstances: ['learning'], values: ['education'] } },
  'did:example:sam': { handle: 'sam.example', displayName: 'Sam Lindqvist', color: '#5ED6B2', rel: 'you-follow', tangled: 'follows-you', known: ['did:example:kai'],
    profile: { bio: 'I teach intro programming and make little tools for my class.', plans: ['chatgpt'], budget: 'sponsored', circumstances: ['educator'], values: ['education', 'accessibility'],
      setups: [{ harness: 'codex', models: ['gpt-5-codex'], plan: 'School pays', runsOn: 'cloud' }], forecast: { level: 'drizzle' } } }
};

const SEEDS = [
  { id: '3sq-juniper', by: 'did:example:juniper', at: 2 * 3600e3, value: {
    title: 'Keyboard navigation for the flashcard grid', stage: 'seedling',
    subject: { $type: sq('githubIssue'), url: 'https://github.com/example/flashdeck/issues/14', repo: 'example/flashdeck', number: 14 },
    spec: 'Right now the card grid only works with a mouse, so a couple of my classmates can’t use it.\n\n**Done looks like**\n- Arrow keys move between cards, Enter flips one\n- Focus is visible (the outline is currently removed in `grid.css`)\n- Screen readers announce “card 3 of 20, front”\n\nPlease don’t pull in a component library: it’s plain JS on purpose.',
    wants: { tests: 'welcome', maxDiffLines: 250, notes: 'I’d love to learn from it, so small commits with clear messages please.' },
    tags: ['javascript', 'accessibility', 'css'], values: ['accessibility'], size: 'small', audience: { $type: sq('mutuals') } } },
  { id: '3sq-tomas', by: 'did:example:tomas', at: 26 * 3600e3, value: {
    title: 'Add a --json flag to tidepool status', stage: 'established',
    subject: { $type: sq('tangledIssue'), url: 'https://tangled.org/tomas.example/tidepool/issues/31', repoUrl: 'https://tangled.org/tomas.example/tidepool' },
    spec: 'Scripts keep scraping the human output. A `--json` flag should print one object per peer: `{ "peer", "lastSync", "pending" }`.\n\nKeep the human output byte-for-byte identical.',
    wants: { families: ['claude'], level: 'frontier', tests: 'required', maxDiffLines: 200 },
    tags: ['rust', 'cli'], values: ['local-first'], size: 'small', audience: { $type: sq('following') } } },
  { id: '3sq-amara', by: 'did:example:amara', at: 3 * day, value: {
    title: 'Export volunteer shifts to a calendar file', stage: 'young',
    subject: { $type: sq('githubIssue'), url: 'https://github.com/example/foodshare-volunteers/issues/7', repo: 'example/foodshare-volunteers', number: 7 },
    spec: 'Volunteers want their shifts in their own calendars. A “Add to calendar” link per person that serves an `.ics` with their upcoming shifts would be perfect.\n\nIt’s a small Django app. Please keep it boring and well commented: I’m the only maintainer.',
    wants: { tests: 'welcome', notes: 'No new paid services.' },
    tags: ['python', 'django'], values: ['mutual-aid', 'civic'], size: 'medium', audience: { $type: sq('anyone') } } },
  { id: '3sq-kai', by: 'did:example:kai', at: 5 * day, value: {
    title: 'Fix the flaky timezone test', stage: 'established',
    subject: { $type: sq('knotlessIssue'), url: 'https://knotless.dev/kai.example/almanac/issue/did:example:kai/3mzissue88', repoUrl: 'https://knotless.dev/kai.example/almanac', uri: 'at://did:example:kai/dev.knotless.issue/3mzissue88' },
    spec: '`TestNextOccurrence` fails about one run in twenty around midnight UTC. I suspect it reads the wall clock somewhere.',
    wants: { tests: 'required' }, tags: ['go', 'testing'], size: 'tiny', parallel: true, audience: { $type: sq('mutuals') } } },
  { id: '3sq-priya', by: 'did:example:priya', at: 9 * 3600e3, value: {
    title: 'Dark mode for the carbon calculator', stage: 'young',
    subject: { $type: sq('repo'), url: 'https://github.com/example/footprint', forge: 'github', name: 'example/footprint' },
    spec: 'The calculator is unreadable at night. Respect `prefers-color-scheme`, and add a toggle that remembers the choice.\n\nThe charts use hard-coded colours in `charts.js`: those need tokens too.',
    wants: { families: ['claude', 'gpt'], tests: 'none', maxDiffLines: 400 },
    tags: ['css', 'javascript'], values: ['climate'], size: 'small', audience: { $type: sq('mutuals') } } },
  { id: '3sq-mo', by: 'did:example:mo', at: 30 * 3600e3, private: true, value: {
    title: 'Import our reading list from a Goodreads export', stage: 'seedling',
    subject: { $type: sq('repo'), url: 'https://github.com/example/spine-club-site', forge: 'github', name: 'example/spine-club-site' },
    spec: 'We keep our shelf in a Google Sheet and it’s a mess. Goodreads exports a CSV: a page where I upload it and it fills `books.json` would save me hours.\n\nI’m still learning, so please explain what you did in the PR.',
    wants: { tests: 'welcome' }, tags: ['javascript'], values: ['education'], size: 'small', audience: { $type: sq('group'), group: GROUP.did } } },
  { id: '3sq-sam', by: 'did:example:sam', at: 8 * day, state: 'sprouted', forge: { issue: { title: 'Show the hint we already have', state: 'closed' } }, value: {
    title: 'Give the quiz app a “show me a hint” button', stage: 'young',
    subject: { $type: sq('githubIssue'), url: 'https://github.com/example/quizbowl/issues/3', repo: 'example/quizbowl', number: 3 },
    spec: 'Each question has a `hint` field we never show. A button that reveals it (and marks the answer as hinted) would help my students.',
    wants: { tests: 'welcome' }, tags: ['javascript', 'education'], values: ['education'], size: 'tiny', audience: { $type: sq('anyone') } } },
  // An idea from someone who won't build it: there's no repo, and whoever runs with it keeps it.
  { id: '3sq-mo-idea', by: 'did:example:mo', at: 14 * 3600e3, value: {
    title: 'Bookmarks we can print from our reading list',
    spec: 'I’m not going to build this, but our book club would use it every month.\n\nPaste in a list of titles and authors, and get a page of bookmarks to print and cut out, one per book. Six to a page would be perfect.\n\nIt doesn’t need accounts or anything clever. A single web page is plenty.',
    owner: 'helper', parallel: true, tags: ['printing', 'books'], values: ['education'], size: 'small', audience: { $type: sq('anyone') } } },
  // One the board has archived (./archive.js): Kai turned in a pull request weeks ago, and
  // Juniper hasn't been back to it since she asked.
  { id: '3sq-juniper-keys', by: 'did:example:juniper', at: 26 * day, value: {
    title: 'Keyboard shortcuts for the flashcard app', stage: 'young',
    subject: { $type: sq('githubIssue'), url: 'https://github.com/example/flashdeck/issues/5', repo: 'example/flashdeck', number: 5 },
    spec: 'Flipping cards with the mouse is slow. Space to flip, and the arrow keys for “got it” and “again”, would make it usable with one hand.',
    wants: { tests: 'welcome' }, tags: ['javascript', 'accessibility'], values: ['accessibility', 'education'], size: 'tiny', audience: { $type: sq('anyone') } } },
  // Two you helped finish a while back: they're what's in the garden you've watered.
  { id: '3sq-priya-done', by: 'did:example:priya', at: 21 * day, state: 'sprouted', value: {
    title: 'A carbon label for recipes',
    spec: 'Paste in a recipe and get a rough footprint per serving, with the biggest ingredient called out. I’d use it on my blog.',
    owner: 'helper', parallel: true, tags: ['climate'], values: ['climate'], size: 'small', audience: { $type: sq('mutuals') },
    thanks: 'It’s on my blog now and people actually read the labels. Thank you!' } },
  { id: '3sq-tomas-done', by: 'did:example:tomas', at: 30 * day, state: 'sprouted', forge: { issue: { title: 'Sync gives up on the first dropped connection', state: 'closed' } }, value: {
    title: 'Retry sync when the network drops', stage: 'established',
    subject: { $type: sq('tangledIssue'), url: 'https://tangled.org/tomas.example/tidepool/issues/27', repoUrl: 'https://tangled.org/tomas.example/tidepool' },
    spec: 'A dropped connection ends the whole sync. Three tries with a short wait between them would cover almost every case.',
    wants: { tests: 'required' }, tags: ['rust'], values: ['local-first'], size: 'small', audience: { $type: sq('following') },
    thanks: 'This was the bug people hit most. Thank you for the careful tests.' } },
  // One of your own, most of the way round: a friend's pull request has been merged, and it's
  // waiting for you to mark it sprouted.
  { id: '3sq-you', by: ME, at: 6 * day, forge: { issue: { title: 'README screenshots are out of date', state: 'open' } }, value: {
    title: 'Fresh screenshots for the README, light and dark', stage: 'seedling',
    subject: { $type: sq('githubIssue'), url: 'https://github.com/example/pocket-almanac/issues/12', repo: 'example/pocket-almanac', number: 12 },
    spec: 'The README still shows the old look. Two new screenshots of the main screen, one in each theme, at the same window size.',
    wants: { tests: 'none' }, tags: ['docs'], size: 'tiny', audience: { $type: sq('mutuals') } } }
];
const TAKES = [
  { id: '3tk-kai-amara', by: 'did:example:kai', on: '3sq-amara', at: 2 * day, value: { setup: { harness: 'claude-code', models: ['claude-opus-5-5'] }, note: 'On it this weekend', until: ago(-day) } },
  // Priya said she'd be done in three days, and that was yesterday: the ask shows as free again (../core/takes.js).
  { id: '3tk-priya-kai', by: 'did:example:priya', on: '3sq-kai', at: 4 * day, value: { setup: { harness: 'codex' }, note: 'Should be quick', until: ago(day) } },
  { id: '3tk-kai-sam', by: 'did:example:kai', on: '3sq-sam', at: 7 * day, value: { setup: { harness: 'claude-code', models: ['claude-opus-5-5'] } } },
  { id: '3tk-juniper-you', by: 'did:example:juniper', on: '3sq-you', at: 5 * day, value: { setup: { harness: 'claude-code', models: ['claude-sonnet-5-5'] } } }
];
const DELIVERIES = [
  { id: '3dl-kai-juniper', by: 'did:example:kai', on: '3sq-juniper-keys', at: 19 * day, state: 'open', value: { url: 'https://github.com/example/flashdeck/pull/6', setup: { harness: 'claude-code', models: ['claude-opus-5-5'] }, note: 'Space, ← and →, and a list of them under “?”.' } },
  { id: '3dl-kai-sam', by: 'did:example:kai', on: '3sq-sam', at: 6 * day, state: 'merged', value: { url: 'https://github.com/example/quizbowl/pull/4', setup: { harness: 'claude-code', models: ['claude-opus-5-5'] }, note: 'Hint button plus a little “hinted” badge on the score screen.' } },
  { id: '3dl-juniper-you', by: 'did:example:juniper', on: '3sq-you', at: 4 * day, state: 'merged', value: { url: 'https://github.com/example/pocket-almanac/pull/13', setup: { harness: 'claude-code', models: ['claude-sonnet-5-5'] }, note: 'Both themes, taken at the same window size.' } },
  { id: '3dl-you-priya', by: ME, on: '3sq-priya-done', at: 18 * day, value: { url: 'https://github.com/you-example/recipe-footprint', setup: { harness: 'claude-code', models: ['claude-sonnet-5-5'] }, note: 'One page, no accounts. The numbers are rough and say so.' } },
  { id: '3dl-you-tomas', by: ME, on: '3sq-tomas-done', at: 27 * day, state: 'merged', value: { url: 'https://tangled.org/tomas.example/tidepool/pulls/29', setup: { harness: 'claude-code', models: ['claude-sonnet-5-5'] } } }
];
// What people have said on a few of them: a question and its answer, a thank-you, and a note
// on one of your own that you can reply to. `to` is the comment one replies to. On the ones
// on a Tangled or knotless issue, they're the issue's comments (as if read from the forge),
// and knotless's are one list with no replies.
const COMMENTS = [
  { id: '3cm-juniper-tomas', by: 'did:example:juniper', on: '3sq-tomas', at: 20 * 3600e3, value: { text: 'Should peers that have never synced be in the list too? I’d guess with `"lastSync": null`.' } },
  { id: '3cm-tomas-juniper', by: 'did:example:tomas', on: '3sq-tomas', to: '3cm-juniper-tomas', at: 18 * 3600e3, value: { text: 'Yes, with null. Scripts need to see them to know they’re stuck.' } },
  { id: '3cm-priya-kai', by: 'did:example:priya', on: '3sq-kai', at: 3 * day, value: { text: 'I can make it fail every time with `TZ=Pacific/Kiritimati`. It’s the `time.Now()` in `next.go`, I think.' } },
  { id: '3cm-kai-priya', by: 'did:example:kai', on: '3sq-kai', at: 3 * day - 7200e3, value: { text: 'That’s the one. A clock passed in from the test would fix it.' } },
  { id: '3cm-kai-amara', by: 'did:example:kai', on: '3sq-amara', at: 2 * day + 3600e3, value: { text: 'Should the calendar file have past shifts in it too, or only the ones coming up?' } },
  { id: '3cm-amara-kai', by: 'did:example:amara', on: '3sq-amara', to: '3cm-kai-amara', at: 2 * day, value: { text: 'Only the ones coming up. The next three months is plenty: people mostly want next weekend.' } },
  { id: '3cm-sam-juniper', by: 'did:example:sam', on: '3sq-juniper', at: 3600e3, value: { text: 'My students would get a lot out of this too. Happy to test it with a screen reader once there’s a branch.' } },
  { id: '3cm-juniper-sam', by: 'did:example:juniper', on: '3sq-juniper', to: '3cm-sam-juniper', at: 1800e3, value: { text: 'Yes please! I’ll link it here as soon as someone’s on it.' } },
  { id: '3cm-juniper-you', by: 'did:example:juniper', on: '3sq-you', at: 4 * day - 3600e3, value: { text: 'I took both at 1280×800, the size the old ones were. Shout if you’d like them bigger.' } },
  { id: '3cm-tomas-done', by: 'did:example:tomas', on: '3sq-tomas-done', at: 26 * day, value: { text: 'Merged, and it’s in the 0.9 release. Thank you, this was the bug people hit most.' } }
];
// Tangled vouches, for the example: the two people you vouch for, and who each of them
// vouches for. So Tomás and Juniper carry a mark you never gave them yourself.
const MY_VOUCHES = {
  'did:example:priya': { kind: 'vouch', reason: 'Careful with data, and says so when she isn’t sure.', at: ago(40 * day) },
  'did:example:kai': { kind: 'vouch', reason: 'Reads what his agents write before he sends it.', at: ago(90 * day) }
};
const VOUCHED = {
  'did:example:priya': { 'did:example:tomas': { kind: 'vouch', reason: 'Maintains tidepool with a lot of patience.', at: ago(60 * day) } },
  'did:example:kai': { 'did:example:tomas': { kind: 'vouch', reason: '', at: ago(120 * day) }, 'did:example:juniper': { kind: 'vouch', reason: 'Small, clear commits. Asks good questions.', at: ago(20 * day) } }
};
// How you know each of them (./ties.js): on Bluesky from `rel` above, on Tangled from `tangled`,
// and `known` is who among the people you follow on Bluesky follows them (with `knownMore` unnamed).
const TIE = { mutual: { following: true, followedBy: true }, 'follows-you': { following: false, followedBy: true }, 'you-follow': { following: true, followedBy: false } };
const tiesOf = did => did === ME || !PEOPLE[did] ? null : { bsky: TIE[PEOPLE[did].rel] || { following: false, followedBy: false }, tangled: TIE[PEOPLE[did].tangled] || { following: false, followedBy: false } };
const MY_PROFILE = {
  bio: 'I build small web things, and my plan usually has some left at the reset.', plans: ['claude'], budget: 'medium', values: ['accessibility', 'open-source', 'climate'], priorities: ['low-budget', 'students', 'values-aligned'], offering: ['javascript', 'css', 'python'],
  setups: [{ harness: 'claude-code', models: ['claude-sonnet-5-5'], plan: 'Claude Pro', runsOn: 'local' }], forecast: { level: 'showers', models: ['claude-sonnet-5-5'] }
};

// `groups`: whether private seeds in groups are part of it (GROUPS in ns.js). Without them
// the example has no group seed, no groups to share a profile with, and nothing kept back.
export function createDemoSource({ store = null, me: meOverride = null, groups = true } = {}){
  const saved = store?.get('rainshare') || {};
  const state = { preferences: saved.preferences || null, follows: !!saved.follows, profile: saved.profile || MY_PROFILE, hidden: groups ? saved.hidden || ['budget'] : [], share: groups ? saved.share ?? [GROUP.did] : [], mine: saved.mine || [], takes: saved.takes || [], deliveries: saved.deliveries || [], comments: saved.comments || [], removed: saved.removed || [], edits: saved.edits || {}, added: saved.added || [], vouches: saved.vouches || MY_VOUCHES };
  const save = () => store?.set('rainshare', state);
  const me = { did: ME, handle: meOverride?.handle || 'you.example', displayName: meOverride?.displayName || 'You', avatar: meOverride?.avatar || null };

  // As Rainshare shows them: their Bluesky profile, with their Rainshare name if they gave one.
  const bluesky = did => did === ME ? me : { did, handle: PEOPLE[did]?.handle, displayName: PEOPLE[did]?.displayName, avatar: null, color: PEOPLE[did]?.color, description: PEOPLE[did]?.description || '' };
  const person = did => did === ME ? shown(me, state.profile) : shown(bluesky(did), PEOPLE[did]?.profile);
  const groupOf = x => x.private ? GROUPS[x.group] || GROUP : null;
  const uriOf = (by, coll, id, g) => g ? `${g.space}/${by}/${coll}/${id}` : `at://${by}/${coll}/${id}`;
  const cidOf = id => 'bafyexample' + id.replace(/[^a-z0-9]/g, '');
  const rec = (x, coll) => ({ uri: uriOf(x.by, coll, x.id, groupOf(x)), cid: cidOf(x.id), repo: x.by, rkey: x.id, value: { $type: coll, createdAt: ago(x.at), ...x.value }, author: person(x.by) });

  function items(){
    const all = [...SEEDS.map(x => ({ ...x, value: { ...x.value, ...(x.state ? { state: x.state } : {}) } })), ...state.mine]
      .filter(x => !state.removed.includes(x.id) && (groups || !x.private))
      .map(x => ({ ...x, value: { ...x.value, ...(state.edits[x.id] || {}) } }));
    // The example takes and deliveries point at their seed the way real ones do: a strong ref.
    const on = x => { const s = SEEDS.find(q => q.id === x.on); return { ...x, value: { ...x.value, seed: { uri: uriOf(s.by, SEED, s.id, groupOf(s)), cid: cidOf(s.id) } } }; };
    const takes = [...TAKES.map(t => ({ ...rec(on(t), TAKE), ties: tiesOf(t.by) })), ...state.takes.map(t => ({ ...t, author: me }))];
    // What the forge would say is part of the pretence (`state` on a delivery, `forge` on a
    // seed): for real seeds it's asked of GitHub or Tangled, in status.js.
    const dels = [...DELIVERIES.map(d => ({ ...rec(on(d), DELIVERY), ties: tiesOf(d.by), ...(d.state ? { state: d.state } : {}) })), ...state.deliveries.map(d => ({ ...d, author: me }))];
    // A reply points at the comment it answers the same way. One on an issue is where the
    // forge keeps it: Tangled's with the repo, knotless's in its writer's own account.
    const forgeOf = id => { const s = SEEDS.find(q => q.id === id); return talksOn({ value: s.value, space: groupOf(s)?.space }); };
    const commentUri = c => ({ tangled: `at://did:example:repo/org.tangled.feed.comment/${c.id}`, knotless: `at://${c.by}/dev.knotless.comment/${c.id}` })[forgeOf(c.on)] || uriOf(c.by, COMMENT, c.id, groupOf(SEEDS.find(q => q.id === c.on)));
    const comms = [...COMMENTS.map(c => {
      const r = rec(on(c), COMMENT), to = c.to && COMMENTS.find(x => x.id === c.to), forge = forgeOf(c.on);
      return { ...r, uri: commentUri(c), ...(forge ? { forge } : {}), value: { ...r.value, ...(to ? { parent: { uri: commentUri(to), cid: cidOf(to.id) } } : {}) } };
    }), ...state.comments.map(c => ({ ...c, author: me }))];
    return all.map(x => {
      const r = rec(x, SEED);
      const mine = x.by === ME, priv = !!x.private, g = groupOf(x);
      if (x.value.createdAt) r.value = x.value;
      const sqUri = r.uri;
      return {
        ...r, example: true, space: g?.space || null, group: g, ...(x.forge || {}),
        closeness: mine ? 'self' : priv ? 'group' : closeness({ viewer: ME, author: x.by, rel: relOf(x.by) }), ties: tiesOf(x.by),
        profile: mine ? state.profile : PEOPLE[x.by]?.profile || null,
        takes: takes.filter(t => t.value.seed?.uri === sqUri),
        deliveries: dels.filter(d => d.value.seed?.uri === sqUri),
        comments: comms.filter(c => c.value.seed?.uri === sqUri),
        talk: talksOn({ value: x.value, space: g?.space }) ? { forge: talksOn({ value: x.value, space: g?.space }), read: true, more: false } : null
      };
    }).map(it => {
      // One that sprouted before you arrived names the work that did it, as a real one would.
      // (It was accepted the day after the work came in, as near as the pretence says.)
      if (it.value.state === 'sprouted' && !it.value.sproutedWith && it.deliveries.length) {
        const last = Math.max(...it.deliveries.map(d => Date.parse(d.value.createdAt)));
        it.value = { ...it.value, sproutedWith: it.deliveries.map(d => ({ uri: d.uri, cid: d.cid })), updatedAt: it.value.updatedAt || new Date(Math.min(Date.now(), last + 20 * 3600e3)).toISOString() };
      }
      return it;
    }).sort((a, b) => String(b.value.createdAt).localeCompare(String(a.value.createdAt)));
  }
  const relOf = did => ({ mutual: { following: true, followedBy: true }, 'follows-you': { followedBy: true }, 'you-follow': { following: true } })[PEOPLE[did]?.rel] || null;
  const find = uri => items().find(i => i.uri === uri) || null;
  const pause = v => new Promise(r => setTimeout(() => r(v), 180));
  let n = 0;
  const tid = p => `3${p}-${Date.now().toString(36)}${(n++).toString(36)}`;

  return {
    viewer: ME, signedIn: true, canPrivate: groups, demo: true, me,
    board: () => pause({ items: items(), notes: [] }),
    seed: uri => pause(find(uri)),
    async profileOf(did){
      if (did === ME) return { person: person(ME), bluesky: me, public: R.publicProfile(state.profile, state.hidden), merged: state.profile, hidden: state.hidden, groups: state.share.includes(GROUP.did) ? [GROUP] : [] };
      const p = PEOPLE[did];
      return p ? { person: person(did), bluesky: bluesky(did), public: p.profile, merged: p.profile, hidden: [], groups: [], ties: tiesOf(did) } : { person: { did }, bluesky: { did }, public: null, merged: null, hidden: [], groups: [], ties: null };
    },
    async saveProfile(input, { hidden = [], share = [] } = {}){
      state.profile = R.profile(input, state.profile); state.hidden = groups ? hidden : []; state.share = groups ? share : []; save();
      return pause(state.profile);
    },
    async plant(input, { group } = {}){
      const g = group ? GROUPS[group?.did || group] || GROUP : null;
      const value = R.seed({ ...input, group: g?.did });
      const x = { id: tid('sq'), by: ME, at: 0, private: !!g, group: g?.did, value };
      state.mine.unshift(x); save();
      return pause({ uri: uriOf(ME, SEED, x.id, g), cid: cidOf(x.id), space: g?.space || null });
    },
    async update(item, input){
      const record = R.seed({ ...item.value, ...input, group: item.group?.did }, item.value);
      if (input.state === 'open') delete record.state;
      const own = state.mine.find(x => x.id === item.rkey);
      if (own) own.value = record; else state.edits[item.rkey] = record;
      save(); return pause(record);
    },
    async remove(item){ state.mine = state.mine.filter(x => x.id !== item.rkey); state.removed.push(item.rkey); save(); return pause(); },
    async preferences(){ return pause(state.preferences); },
    async savePreferences(input){ state.preferences = R.preferences(input, state.preferences); save(); return pause(state.preferences); },
    // Following @rainshare.dev, for its messages: here it's only a note in this browser.
    async followsRainshare(){ return pause(state.follows); },
    async followRainshare(){ const was = state.follows; state.follows = true; save(); return pause({ followed: !was }); },
    async take(item, { setup, note, days } = {}){
      const value = R.take({ seed: item, setup, note, days });
      const id = tid('tk');
      const t = { uri: uriOf(ME, TAKE, id, item.group), cid: cidOf(id), repo: ME, rkey: id, value };
      state.takes.push(t); save(); return pause(t);
    },
    async moreTime(item, days){
      const t = state.takes.find(x => x.value.seed?.uri === item.uri);
      if (!t) throw new Error('You aren’t on this one.');
      t.value = R.moreTime(t.value, days); save(); return pause(t);
    },
    async drop(item){ state.takes = state.takes.filter(t => t.value.seed?.uri !== item.uri); save(); return pause(); },
    async turnIn(item, input){
      const value = R.delivery({ ...input, seed: item, take: state.takes.find(t => t.value.seed?.uri === item.uri) });
      const id = tid('dl');
      const d = { uri: uriOf(ME, DELIVERY, id, item.group), cid: cidOf(id), repo: ME, rkey: id, value };
      state.deliveries.push(d); save(); return pause(d);
    },
    // On an ask on a Tangled or knotless issue, it's pretended onto the issue, the way the
    // real one would be posted there: knotless takes no replies, and nothing leaves this browser.
    async comment(item, { text, parent } = {}){
      const forge = talksOn(item), id = tid('cm');
      if (forge) {
        if (parent && parent.forge !== forge) throw new Error('That comment is only on Rainshare, so a reply to it can’t go on the issue.');
        if (parent && forge === 'knotless') throw new Error('Comments on a knotless issue can’t be replies. Write a comment instead.');
        const said = String(text || '').trim();
        if (!said) throw new Error('Say something first.');
        const uri = forge === 'tangled' ? `at://did:example:repo/org.tangled.feed.comment/${id}` : `at://${ME}/dev.knotless.comment/${id}`;
        const c = fromForge({ uri, cid: cidOf(id), by: ME, text: said, createdAt: new Date().toISOString(), replyTo: parent ? { uri: parent.uri, cid: parent.cid } : null }, item.uri, forge);
        state.comments.push(c); save(); return pause(c);
      }
      const value = R.comment({ seed: item, parent, text });
      const c = { uri: uriOf(ME, COMMENT, id, item.group), cid: cidOf(id), repo: ME, rkey: id, value };
      state.comments.push(c); save(); return pause(c);
    },
    async uncomment(item, c){
      if (c?.forge) throw new Error(`It’s on ${c.forge === 'tangled' ? 'Tangled' : 'knotless'}. Change or delete it there.`);
      if (c?.repo !== ME) throw new Error('Only the person who wrote a comment can delete it.');
      state.comments = state.comments.filter(x => x.uri !== c.uri); save(); return pause();
    },
    forget(){},
    reset(){ store?.set('rainshare', null); Object.assign(state, { preferences: null, follows: false, profile: MY_PROFILE, hidden: groups ? ['budget'] : [], share: groups ? [GROUP.did] : [], mine: [], takes: [], deliveries: [], comments: [], removed: [], edits: {}, added: [], vouches: MY_VOUCHES }); },
    groups: () => Promise.resolve(!groups ? [] : [GROUP, HACKERS]),
    group: who => Promise.resolve([GROUP, HACKERS].find(g => g.did === who || g.handle === String(who).replace(/^@/, '').toLowerCase()) ? (g => ({ did: g.did, handle: g.handle, name: g.name, memberCount: g.memberCount, mine: groups ? g : null }))([GROUP, HACKERS].find(g => g.did === who || g.handle === String(who).replace(/^@/, '').toLowerCase())) : null),
    boardOf: did => !groups ? null : did === GROUP.did ? { status: 'open' } : did === HACKERS.did ? { status: 'missing' } : null,
    reach: () => Promise.resolve({ following: 312, followers: 1204, mutuals: 84 }),
    lists: () => Promise.resolve([{ uri: 'at://did:example:you/app.bsky.graph.list/trusted', name: 'People whose agents I trust', count: 12 }]),
    tangledRepos: () => Promise.resolve([{ uri: 'at://did:example:garden/org.tangled.repo.manifest/self', name: 'garden', repoDid: 'did:example:garden', url: 'https://tangled.org/you.example/garden', description: 'My little static site generator' }]),
    tangledIssues: () => Promise.resolve([
      { uri: 'at://did:example:garden/org.tangled.track.ticket/3iss1', cid: 'bafyexampleiss1', title: 'RSS feed skips drafts incorrectly', body: '' },
      { uri: 'at://did:example:garden/org.tangled.track.ticket/3iss2', cid: 'bafyexampleiss2', title: 'Add a sitemap.xml', body: '' }
    ]),
    gardenOf: did => pause(wateredBy(did, items())),
    // What the forge says about each pull request is part of the pretence (`state` above).
    buddingOf: did => pause(budsOf(did, items())),
    // What someone's been doing, from the same records the real one reads from their account.
    // (Comments on a Tangled or knotless issue are the forge's, so they aren't among them.)
    activityOf(did){
      const all = items(), of = k => all.flatMap(it => (it[k] || []).filter(r => r.repo === did && !r.forge));
      const said = did === ME ? state.vouches || {} : VOUCHED[did] || {};
      const vouches = Object.entries(said).filter(([, v]) => v.kind === 'vouch').map(([d, v]) => ({ did: d, kind: v.kind, reason: v.reason, at: v.at, person: person(d) }));
      const stories = activityOf(did, { asks: all.filter(it => it.repo === did), takes: of('takes'), deliveries: of('deliveries'), comments: of('comments'), vouches, seeds: new Map(all.map(it => [it.uri, it])) });
      for (const s of stories) for (const st of s.steps) if (st.with) st.people = st.with.map(person);
      return pause(stories);
    },
    // Posting to a forge is pretended here: nothing leaves this browser. An issue gets a
    // made-up address on the repo it was opened on, and a comment just says where it would show.
    async forgeIssue(subject){
      const page = repoPageOf(subject), forge = writableForge(subject);
      if (!forge || !page) throw new Error('Rainshare can open issues on knotless and Tangled only.');
      const key = tid('is');
      return pause(forge === 'knotless' ? knotlessIssueSubject(page, `at://${ME}/dev.knotless.issue/${key}`)
        : { $type: `${SEED}#tangledIssue`, uri: `at://did:example:repo/org.tangled.track.ticket/${key}`, repoUrl: page, url: `${page}/issues/${key}` });
    },
    forgeComment: subject => pause({ href: subject?.url || null }),
    // A pull request is pretended the same way: the form offers a repo and "your fork" of it,
    // with a branch an agent might have pushed, and opening one gives a made-up address.
    async pullChoices(subject){
      const page = repoPageOf(subject), forge = writableForge(subject);
      if (!forge || !page) throw new Error('Rainshare can open pull requests on knotless and Tangled only.');
      const name = page.split('/').pop(), label = page.replace(/^https:\/\/[^/]+\//, '');
      return pause({ forge, page, base: 'main', bases: ['main'], template: '', sources: [
        { id: 'example:repo', label, page, fork: false, branches: ['main'] },
        { id: 'example:fork', label: `you.example/${name}`, page: page.replace(label, `you.example/${name}`), fork: true, branches: ['rainshare-work', 'main'] }] });
    },
    async forgePull(subject){
      const page = repoPageOf(subject), forge = writableForge(subject);
      if (!forge || !page) throw new Error('Rainshare can open pull requests on knotless and Tangled only.');
      const key = tid('pr'), uri = forge === 'knotless' ? `at://${ME}/dev.knotless.pull/${key}` : `at://did:example:repo/org.tangled.track.ticket/${key}`;
      return pause({ uri, url: forge === 'knotless' ? knotlessPage(page, uri) : `${page}/pulls/${key}` });
    },
    // Tangled's vouch network, pretended: you vouch for Priya, and Priya and Kai have vouched
    // for a couple of the others, so their names carry a mark and yours can be added.
    vouchCircle: () => pause({
      mine: new Map(Object.entries(state.vouches || {})),
      circle: Object.entries(VOUCHED).filter(([did]) => (state.vouches || {})[did]?.kind === 'vouch').map(([did, said]) => ({ did, said: new Map(Object.entries(said)) })),
      partial: false
    }),
    async vouchFor(did, { reason } = {}){ state.vouches = { ...(state.vouches || {}), [did]: { kind: 'vouch', reason: String(reason || '').trim().slice(0, 256), at: new Date().toISOString() } }; save(); return pause(state.vouches[did]); },
    async unvouch(did){ const { [did]: _, ...rest } = state.vouches || {}; state.vouches = rest; save(); return pause(); },
    evidenceFor: () => Promise.resolve([]),
    knownFollowers: did => pause(!PEOPLE[did] ? null : { people: PEOPLE[did].known.slice(0, 6).map(person), count: PEOPLE[did].known.length + (PEOPLE[did].knownMore || 0), partial: false }),
    knotlessRepos: () => Promise.resolve([{ uri: 'at://did:example:you/dev.knotless.repo/tally', name: 'tally', url: 'https://knotless.dev/you.example/tally', description: 'Adds up receipts' }]),
    knotlessIssues: () => Promise.resolve([
      { uri: 'at://did:example:you/dev.knotless.issue/3iss3', title: 'Dates in ISO 8601 are read as text', body: '' },
      { uri: 'at://did:example:you/dev.knotless.issue/3iss4', title: 'Totals round each line, not the sum', body: '' }
    ])
  };
}
