// The record types, and the words people see for their values. Plain data, so the
// browser apps and the CLI and MCP server read the same lists.
export const NS = 'dev.rainshare';
export const PROFILE = NS + '.profile', SEED = NS + '.seed', TAKE = NS + '.take', DELIVERY = NS + '.delivery', COMMENT = NS + '.comment';
// Your settings: how "Direct my agent" works for you. One record, kept in your own repo.
export const PREFERENCES = NS + '.preferences';
export const COLLECTIONS = [PROFILE, SEED, TAKE, DELIVERY, COMMENT, PREFERENCES];
// Rainshare's own moderation: what @rainshare.dev has hidden (./moderation.js). Only records in
// that one account's repo count, so it isn't one of everyone's collections above, and only
// that account's sign-in asks to write it (../src/scope.js).
export const MODERATION = NS + '.moderation';
// The account that moderates, by its DID: the brand account, @rainshare.dev. It's the same
// account that publishes the lexicons (OWNER in ../lexicons/compat.mjs). Named by its DID, never
// its handle, so a new handle or a move to another server doesn't change whose word counts.
export const MODERATOR = 'did:plc:cmkittusvczhnei4gjt3asiv';
// The space type a group's Rainshare lives in (its private seeds, takes, deliveries, comments
// and profiles). A group has one, keyed `self` (./spaces.js), which an admin of the group adds.
export const BOARD = NS + '.board';
// Where Rainshare lives: every link it writes starts here (an ask's page in a brief, the link an
// agent hands back, a Bluesky post, the CLI's install line, the link preview). It's the
// deployment's own address until the real domain is live. To move it, set RAINSHARE_SITE where
// the site is built and run (Vercel's environment variables), and nothing else changes: the
// build bakes it into the page and the CLI (vite.config.js), and the functions in ../api read it
// as they run. Links to the old address keep working wherever one is read (a pull request that
// mentions an ask is matched by its path, not its host).
export const DEFAULT_SITE = 'https://rainshare.vercel.app';
const siteFrom = v => { try { const u = new URL(String(v || '')); return u.protocol === 'https:' || u.hostname === 'localhost' || u.hostname === '127.0.0.1' ? u.origin : ''; } catch (_) { return ''; } };
/* global __RAINSHARE_SITE__ */
export const SITE = siteFrom(typeof __RAINSHARE_SITE__ !== 'undefined' ? __RAINSHARE_SITE__ : typeof process !== 'undefined' ? process.env?.RAINSHARE_SITE : '') || DEFAULT_SITE;
// How far along Rainshare itself is: the board note, the ask screen, the CLI and the MCP server
// read it. index.html writes the word out by hand in the badge, the badge's title and the
// landing line, so change those three with it.
export const STAGE = 'alpha';
// Rainshare's own account on Bluesky, @-mentioned in what people share from the site.
export const HANDLE = 'rainshare.dev';
// The direct messages someone can ask it for (`notify` in their dev.rainshare.preferences,
// sent by ../announcer/src/messages.js). [value, what people read]
export const NOTIFY = [['updates', 'Updates on my asks and my work'], ['newAsks', 'New asks on the board']];
// Which new asks the day's message counts, for someone who has them on: which kinds, and who
// from. Projects are counted unless they're switched off; ideas only once they're switched on,
// for everyone, whenever they switched new asks on. [value, what people read, what it means]
export const ASK_KINDS = [['projects', 'Projects', 'a repo or an issue to work in'], ['ideas', 'Ideas', 'nothing built yet']];
// Who from, by how you know whoever asked: the board's "Who asked" (FROM in ./ties.js, whose
// keys these are), where a follow on Bluesky or Tangled counts. Left out, anyone.
// [value, what people read, what the message says, for one and for more]
export const ASKS_FROM = [
  ['anyone', 'Anyone', '', ''],
  ['mutuals', 'Mutuals: you follow each other', 'a mutual', 'your mutuals'],
  ['following', 'People you follow', 'someone you follow', 'people you follow'],
  ['followers', 'People who follow you', 'someone who follows you', 'people who follow you'],
  ['vouched', 'People your Tangled circle vouched for', 'someone your Tangled circle vouched for', 'people your Tangled circle vouched for']
];
/**
 * Someone's messages, every choice said, from `notify` in their settings:
 * { updates, newAsks, projects, ideas, from }. New asks with neither kind ticked are off.
 */
export function messagesOf(notify){
  const n = notify && typeof notify === 'object' ? notify : {};
  const projects = n.projects !== false, ideas = n.ideas === true;
  return {
    updates: n.updates === true,
    newAsks: n.newAsks === true && (projects || ideas),
    projects, ideas,
    from: ASKS_FROM.some(([k]) => k === n.from) ? n.from : 'anyone'
  };
}
// Bluesky only lets accounts someone follows message them (unless they've changed that), so
// switching messages on follows @rainshare.dev for you: a Bluesky follow record in your own
// repo, whose subject is the account's DID (MODERATOR, above). Sign-in asks to create one
// (../src/scope.js); it never unfollows, so switching messages off leaves the follow be.
export const FOLLOW = 'app.bsky.graph.follow';
export const FOLLOW_SCOPE = `repo:${FOLLOW}?action=create`;
// Rainshare's feedback board (./feedback.js) is a board on userinput.app, and what people do on
// it here is written as userinput.app's own records (app.userinput.*), in their own accounts, so
// it shows the same on userinput.app. userinput.app publishes two permission sets for them:
//   basic  posting, replying, voting, and editing your own posts: what everyone's sign-in asks for
//   full   that, and running a board: statuses, moderators, hiding, bans, pins, locks and the
//          board itself. Only the board's moderators' sign-ins ask for it (BOARD_MODERATORS).
// Each set is asked for by name too, for a server that can't look it up (../src/scope.js), so
// these lists are the sets' own, written out.
export const USERINPUT = 'app.userinput';
export const USERINPUT_SETS = { basic: USERINPUT + '.authBasic', full: USERINPUT + '.authFull' };
export const USERINPUT_BASIC = ['discussion', 'reply', 'upvote', 'downvote', 'edit'].map(n => `${USERINPUT}.${n}`);
export const USERINPUT_FULL = ['space', 'discussion', 'reply', 'upvote', 'downvote', 'status', 'member', 'pin', 'hide', 'ban', 'checkedNotifications', 'visited', 'lock', 'edit'].map(n => `${USERINPUT}.${n}`);
// Who runs the feedback board, by DID, with the handle a sign-in might be started with: the
// board's owner, @rainshare.dev, and @dame.is. Their sign-ins ask to write the board's
// moderation records. A moderator's records only count once the owner has made them one on
// the board (an app.userinput.member record in the owner's repo, which the feedback page can
// write), so this list says whose sign-in asks, not whose word counts.
export const BOARD_MODERATORS = [[MODERATOR, HANDLE], ['did:plc:gq4fo3u6tqzzdkjlwzpb23tj', 'dame.is']];
// Private seeds in a group's space: Atmosphere Groups (https://atmospheregroups.org/spec/),
// whose spaces only the group's members can read. It's opt-in at sign-in ("Your groups", in
// ../src/signin.js), so nobody else's sign-in asks for spaces. Turning this off takes it all
// away again (../src/scope.js, the "Only its members" choice when asking, a group's board,
// "only my groups" on a profile, and groups in the example).
export const GROUPS = true;
// The group host Rainshare asks about your groups: canopy.site, which hosts Atmosphere Groups.
// Its DID names an `#atgrp` service, which is what your own server signs service auth for.
// (The spec has no method for listing someone's groups; canopy.site's own does, so for now
// it's the one host Rainshare finds groups on.)
export const GROUP_HOST = { origin: 'https://canopy.site', did: 'did:web:canopy.site' };
// Groups Rainshare knows by name, for a link to their board (/group/<handle>) and for asking
// them about you when the host won't list your groups. [DID, handle, name]
export const KNOWN_GROUPS = [['did:plc:abqp36iodrdpajuied3h3spq', 'simcluster.canopy.site', 'simcluster']];
// Set aside for now, to keep Rainshare simple while it's early. Each is still in the records
// (old records keep theirs, and nothing is deleted), and turning one on brings it all back:
//   audience     the "Who's it for?" step when asking, and that line on an ask's page. New asks
//                are open to everyone; an ask's audience is still honoured (./circle.js).
//   seedValues   what an ask stands for: asked when asking, and shown on its page
//   priorities   who you'd like to help first: on profiles, and its say in a board's order (./rank.js)
//   forecast     how much rain you have to spare: on profiles, the board, and the CLI's `forecast`
//   values       what you care about: on profiles, and its say in a board's order (./rank.js).
//                Rainshare sticks to the facts of a job for now: where, how big, which models.
//   circumstances  "About them" (a student, between jobs, a maintainer…): on profiles, and its
//                say in a board's order
//   fit          how well an ask suits you (./rank.js), on the site: the drops and "Good fit" on
//                a card, the box that says why on an ask, and the board's "Best for you" order.
//                Off, the board is newest first, and how you know whoever asked is what's shown.
//                The CLI and MCP server still rank by it, since an agent suggesting work uses the reasons.
export const FEATURES = { audience: false, seedValues: false, priorities: false, forecast: false, values: false, circumstances: false, fit: false };

export const HARNESSES = [
  ['claude-code', 'Claude Code'], ['codex', 'Codex'], ['cursor', 'Cursor'], ['gemini-cli', 'Gemini CLI'],
  ['copilot', 'Copilot'], ['opencode', 'opencode'], ['aider', 'Aider'], ['amp', 'Amp'], ['goose', 'Goose'],
  ['windsurf', 'Windsurf'], ['other', 'Something else']
];
// Suggestions only: anything a harness accepts is fine.
export const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'claude-fable-5-1', 'gpt-5', 'gpt-5-codex', 'gemini-3-pro', 'qwen3-coder', 'local'];
// What people call them.
export const MODEL_NAMES = {
  'claude-opus-5-5': 'Opus', 'claude-sonnet-5-5': 'Sonnet', 'claude-haiku-5-5': 'Haiku', 'claude-fable-5-1': 'Fable',
  'gpt-5': 'GPT-5', 'gpt-5-codex': 'GPT-5 Codex', 'gemini-3-pro': 'Gemini 3 Pro', 'qwen3-coder': 'Qwen3 Coder', local: 'a local model',
  opus: 'Opus', sonnet: 'Sonnet', haiku: 'Haiku', fable: 'Fable'
};
export const modelName = m => MODEL_NAMES[String(m).toLowerCase()] || String(m);
// The ones offered as buttons when posting.
export const MODEL_PICKS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5', 'gpt-5-codex', 'gemini-3-pro'];
export const RUNS_ON = [['cloud', 'In the cloud'], ['local', 'On my machine'], ['self-hosted', 'My own server'], ['hybrid', 'A bit of both']];

export const BUDGETS = [
  ['none', 'No paid AI', 'Nothing paid'],
  ['free', 'Free tiers', 'Free tiers only'],
  ['low', 'Under $25', 'Under $25 a month'],
  ['medium', '$25–99', '$25 to $99 a month'],
  ['high', '$100+', '$100 or more a month'],
  ['sponsored', 'Paid for', 'An employer, school or grant pays']
];
// AI plans: what someone pays for to code with AI, or that they don't. It's the first thing
// said about a person, on their profile and beside their asks. It takes over from `budget` and
// a setup's typed `plan`, which older profiles still have and are read when there's no plan.
// [value, what people read]
// By provider, not by tier: whether it's Pro or Max, Plus or Pro, isn't asked.
export const PLANS = [
  ['claude', 'Claude'], ['chatgpt', 'ChatGPT'], ['copilot', 'Copilot'], ['cursor', 'Cursor'], ['gemini', 'Gemini'], ['zai', 'Z.ai GLM'],
  ['free', 'Free tiers only'], ['none', 'No AI plan']
];
// Plans were by tier for a while: a record that says one counts as its provider's.
const PLAN_ALIASES = { 'claude-pro': 'claude', 'claude-max': 'claude', 'chatgpt-plus': 'chatgpt', 'chatgpt-pro': 'chatgpt' };
// A plan that isn't one of these can be written in ("Or another"), and is kept as written, up to
// PLAN_NAME_MAX characters. One that starts with a provider's name, or another name it goes by,
// is that provider's: "Claude Max 20x" is Claude, "GitHub Copilot Pro+" is Copilot.
export const PLAN_NAME_MAX = 40;
const PLAN_NAMES = { claude: ['anthropic'], chatgpt: ['openai'], copilot: ['github copilot'], gemini: ['google gemini', 'google ai'], zai: ['z.ai', 'glm'] };
const startsWithName = (s, n) => s === n || s.startsWith(n + ' ');
/** A plan as it's kept now: a tier from an older record becomes its provider ("claude-max" is "claude"), and so does a provider's plan written out. */
export function planKey(x){
  if (PLAN_ALIASES[x]) return PLAN_ALIASES[x];
  if (typeof x !== 'string' || PLANS.some(([k]) => k === x)) return x;
  const s = x.trim().replace(/\s+/g, ' ').toLowerCase();
  const hit = PLANS.find(([k, l]) => UNPAID.includes(k) ? s === k || s === l.toLowerCase() : [k, l.toLowerCase(), ...(PLAN_NAMES[k] || [])].some(n => startsWithName(s, n)));
  return hit ? hit[0] : x;
}
/** Whether a plan is one written in, not one of PLANS. */
export const typedPlan = x => !PLANS.some(([k]) => k === x);
export const UNPAID = ['free', 'none'];
// Which model families an ask can prefer, and how capable a model: families and a level rather
// than model names, since names change every few months and a helper knows which of theirs fit.
// Any other can be typed in ("Or another"), and a model someone runs from it still matches.
export const FAMILIES = [['claude', 'Claude'], ['gpt', 'GPT'], ['gemini', 'Gemini'], ['deepseek', 'DeepSeek'], ['qwen', 'Qwen'], ['glm', 'GLM'], ['kimi', 'Kimi'], ['mistral', 'Mistral']];
// How capable a model, without naming one. Left out, any level does. [value, name, what it means]
export const LEVELS = [
  ['frontier', 'Frontier', 'the most capable model a family has'],
  ['mid', 'Mid-tier', 'a step below the frontier, capable and lighter on a plan'],
  ['small', 'Small', 'quick and light, for simple jobs']
];
/** A level as it goes before a family: "frontier", "mid-tier", "small". */
export const levelWord = l => String(labelOf(LEVELS, l)).toLowerCase();
/** A family's name: "Claude", or one nobody knows as it was written. */
export const familyName = f => labelOf(FAMILIES, f);
/** A model's family, from its name ("claude-opus-5-5", "gpt-5-codex"), or null. */
export const familyOf = m => {
  const s = String(m || '').toLowerCase();
  return /claude|opus|sonnet|haiku|fable/.test(s) ? 'claude' : /gpt|codex|^o\d/.test(s) ? 'gpt' : /gemini/.test(s) ? 'gemini' : /grok/.test(s) ? 'grok'
    : /deepseek/.test(s) ? 'deepseek' : /qwen/.test(s) ? 'qwen' : /glm|zhipu/.test(s) ? 'glm' : /kimi|moonshot/.test(s) ? 'kimi' : /mistral|devstral|codestral/.test(s) ? 'mistral' : null;
};
// Which families a plan reaches, for matching against the families an ask would like. What each
// plan includes keeps changing, so a match says "Claude models", never which ones or how capable.
export const PLAN_FAMILIES = {
  claude: ['claude'], chatgpt: ['gpt'], gemini: ['gemini'], zai: ['glm'],
  copilot: ['claude', 'gpt', 'gemini'], cursor: ['claude', 'gpt', 'gemini']
};
/** The families a plan reaches: PLAN_FAMILIES's, or for one written in, the family its name says ("Kimi Code" reaches Kimi). */
export const planFamilies = p => PLAN_FAMILIES[p] || (typedPlan(p) && familyOf(p) ? [familyOf(p)] : []);
// Rainshare is about coding subscriptions and the usage they come with, so pay as you go and
// paid by work or school, which were offered for a while, are left out when a record has them.
export const RETIRED_PLANS = ['api', 'work'];
/** Someone's plans, as their record has them: strings only, at most 12. */
export const plansIn = p => [...new Set((Array.isArray(p?.plans) ? p.plans : []).filter(x => typeof x === 'string' && x && !RETIRED_PLANS.includes(x)).map(planKey))].slice(0, 12);
/**
 * Whether someone is without a coding subscription: 'none', 'free', or null when they have one
 * or haven't said. Plans decide it; an older profile's budget only when it said none or free.
 */
export function lowBudgetOf(p){
  const plans = plansIn(p);
  if (plans.length) return plans.some(x => !UNPAID.includes(x)) ? null : plans.includes('free') ? 'free' : 'none';
  return UNPAID.includes(p?.budget) ? p.budget : null;
}

export const FORECAST = [
  ['dry', 'Dry', 'Nothing to spare right now'],
  ['drizzle', 'Drizzle', 'A small task or two'],
  ['showers', 'Showers', 'A few sessions'],
  ['downpour', 'Downpour', 'Lots, and it resets soon']
];

export const CIRCUMSTANCES = [
  ['student', 'Student'], ['learning', 'Learning to code'], ['low-income', 'Low income'], ['between-jobs', 'Between jobs'],
  ['oss-maintainer', 'Open source maintainer'], ['nonprofit', 'Nonprofit or community project'], ['educator', 'Educator'], ['caregiver', 'Caregiver']
];
export const PRIORITIES = [
  ['low-budget', 'People without big AI plans'], ['students', 'Students'], ['low-income', 'People on low incomes'],
  ['newcomers', 'People learning to code'], ['values-aligned', 'Projects that share my values'],
  ['nonprofits', 'Nonprofits and community projects'], ['maintainers', 'Open source maintainers'], ['friends-first', 'Close friends first']
];
export const VALUES = ['accessibility', 'climate', 'privacy', 'local-first', 'open-source', 'education', 'mutual-aid', 'queer', 'art', 'science', 'civic', 'small-web'];

export const AUDIENCES = [
  ['mutuals', 'Mutuals', 'People you follow who follow you back'],
  ['following', 'People I follow', 'Anyone you follow on Bluesky'],
  ['followers', 'My followers', 'Anyone who follows you (anyone can follow you)'],
  ['list', 'A list', 'People on one of your Bluesky lists'],
  ['anyone', 'Everyone', 'Anyone who comes across it']
];
// How long a helper gives themselves to turn an ask in, in days: the choices "Direct my agent"
// offers, the one it starts on, and the most a take can hold an ask (./takes.js).
export const TAKE_DAYS = [[1, 'A day'], [3, '3 days'], [7, 'A week'], [14, '2 weeks']];
export const TAKE_DAYS_DEFAULT = 1;
// The ways "Direct my agent" can hand an ask over (../core/brief.js has the commands).
export const ROUTES = [['brief', 'The prompt, for any agent'], ['web', 'The Claude app, or Claude Code on the web'], ['claude', 'Claude Code'], ['cloud', 'Claude Code in the cloud'], ['codex', 'Codex'], ['cli', 'Rainshare CLI'], ['mcp', 'MCP']];
// A GitHub username: letters, digits and single hyphens between them, 39 at most.
export const GITHUB_LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
/** A GitHub username as typed ("@kai", "github.com/kai", " kai "), as GitHub has it, or null if it can't be one. */
export function githubLogin(s){
  const t = String(s ?? '').trim().replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '').replace(/^@/, '').replace(/\/+$/, '');
  return GITHUB_LOGIN.test(t) ? t : null;
}
export const TESTS = [['required', 'Tests required'], ['welcome', 'Tests welcome'], ['none', 'No tests needed']];
export const SIZES = [['tiny', 'Tiny'], ['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']];
// What's being asked about, by how far along it is: an idea (no repo), or a project that
// exists. The keys are the records' own words (a seed, then a plant's stages), and are drawn
// as one, but what people read is plain. [value, name, what it means]
export const STAGES = [
  ['seed', 'Idea', 'Nothing’s been built yet.'],
  ['seedling', 'Just started', 'There’s a repo and a first sketch.'],
  ['young', 'Taking shape', 'It works, and it’s still changing.'],
  ['established', 'Established', 'People use it and rely on it.']
];
// An idea with no repo yet: who keeps what gets built.
export const OWNERS = [['helper', 'Whoever builds it keeps it'], ['requester', 'Started for the person who asked']];

export const labelOf = (list, v) => (list.find(x => x[0] === v) || [, v])[1];
export const audienceOf = record => String(record?.audience?.$type || '').split('#')[1] || 'anyone';

// What a sign-in has to allow before Rainshare can post to a forge for you. Sign-in asks for
// all of it up front (../src/oauth.js), so nobody is sent back to their server halfway through
// something. A sign-in that was granted less can add a forge later (see ./forgewrite.js).
//   knotless  an issue, a comment or a pull request is a record in your own account
//   Tangled   they're kept with the repo, on its host. Your server gives Rainshare a token,
//             good for a minute, that says a call is yours: one for writing a record there
//             (an issue, a comment, a pull request), one for a pull request's changes, and
//             one for taking a pull request back if its changes are refused. A record in
//             your own account says each post was yours. A vouch for someone is a record in
//             your own account too (./vouch.js).
export const FORGE_SCOPES = {
  knotless: ['repo:dev.knotless.issue?action=create', 'repo:dev.knotless.comment?action=create', 'repo:dev.knotless.pull?action=create'],
  tangled: [
    'rpc:com.atproto.repo.createRecord?aud=*', 'rpc:org.tangled.review.submitPatch?aud=*', 'rpc:com.atproto.repo.deleteRecord?aud=*',
    'repo:org.tangled.graph.attestation?action=create', 'repo:org.tangled.graph.vouch'
  ]
};
