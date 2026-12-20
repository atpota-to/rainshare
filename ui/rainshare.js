// Rainshare's screens, for any host: rainshare.dev (../src/main.js), or another site that
// wants Rainshare inside it. The host hands in a data source (source.js for real
// accounts, demo.js for the example circle) and a few hooks, and calls show(subpath)
// whenever the address changes:
//
//   '' or board        the board: what's open, best first for you, narrowed by who asked if you
//                      like. Short cards in a list, and the one you pick in full beside them (a
//                      sheet from the bottom on phones), with how you know whoever asked. What
//                      you've asked for that's still open is there too, after the rest; all
//                      of it, open or done, is on your own page (profile/<you>). Under what's
//                      open, what's probably done (a pull request merged, the issue closed, and
//                      nobody's marked it done), then what's done
//   seed/<did>/<rkey>  a public seed (a handle works in place of the DID)
//   seed/s/<code>      a private one, in a group's space (its record URI, base64url)
//   group/<handle>     one group's members-only board (a DID works in place of the handle): what
//                      its members have asked for, or why it's closed to you and how to open it
//   new                plant a seed (./post.js)
//   me                 your profile: your AI plan, what you run, and who you are to helpers,
//                      with what you've helped with beside it
//   settings           your settings: how "Direct my agent" works for you, and the messages you'd
//                      like from @rainshare.dev (which follows it for you, so they reach you)
//   profile/<did>      someone's profile and their seeds (a handle works in place of the DID)
//   agents             the CLI and MCP server, for sending agents from a terminal
//   feedback           bugs, requests and ideas about Rainshare itself: its board on userinput.app,
//                      posted, voted on and replied to here, and run here by its moderators (./feedback.js)
//   feedback/<did>/<rkey>  one post on it, and its replies
//   terms, privacy     the Terms of Service and the Privacy Policy (../core/legal.js)
//   releases           what's new on Rainshare: the release notes (../core/releases.js)
//   admin              @rainshare.dev's moderation page: what's hidden, what the checks flagged,
//                      and hiding something. To anyone else it's as if nothing were there.
//
// A host with a landing of its own at its base address (rainshare.dev, host.landing) shows the
// board under it there, signed in or out. The board's own address is then 'board', and
// every way back to the board leads there, to the board on its own.
import { SEED, BOARD, PROFILE, STAGE, HANDLE, SITE, FEATURES, TAKE_DAYS, TAKE_DAYS_DEFAULT, ROUTES, PLANS, UNPAID, plansIn, typedPlan, HARNESSES, MODELS, RUNS_ON, FORECAST, CIRCUMSTANCES, PRIORITIES, VALUES, NOTIFY, ASK_KINDS, ASKS_FROM, messagesOf, labelOf, modelName, githubLogin } from '../core/ns.js';
import { describeSubject, safeHttp, pullState, forkOf, linkedPulls, pullKey, FORGE_NAMES } from '../core/subjects.js';
import { look, carry, standing, notesOf } from '../core/status.js';
import { archived, askerLast } from '../core/archive.js';
import { newRepoPlaces, placesFor } from '../core/forges.js';
import { writableForge, pickSource, pullText, FORGE_SAID } from '../core/forgewrite.js';
import { wordOn, wordText } from '../core/vouch.js';
import { tieOf, tieLines, knownText, TIE_SHORT, FROM, fromMatches } from '../core/ties.js';
import { wateredText, grown, grewAt } from '../core/garden.js';
import { ACTIVITY_KINDS, activityCounts } from '../core/activity.js';
import { audienceLine } from '../core/circle.js';
import { fit, join, pretty, wantPhrase, boardOrder, sortsFor } from '../core/rank.js';
import { whereText, jobAndNotes, modelsText, progressOf, progressShort, relationText, askExcerpt, askSizeText, stateText, pictureOf, stageOf, nounOf, aNoun, whatItIs, planText } from '../core/words.js';
import { renderMarkdown } from '../core/markdown.js';
import { threads, talksOn } from '../core/comments.js';
import { brief, launchers, pageOf, readHandBack, readBranchBack, claudeWeb, webRepoOf, INSTALL, MCP_ADD, CLI_HOME } from '../core/brief.js';
import { strongRef, HARNESS_NAMES, preferences as prefsRecord } from '../core/records.js';
import { activeTakes, lapsed, dueOf } from '../core/takes.js';
import { resolveHandle, knownPerson, parseUri, profiles, pool } from '../core/net.js';
import { splitSpaceUri } from '../core/spaces.js';
import { concerns, alarming } from '../core/scan.js';
import { REASONS, reasonName, isAccount, kindOf as subjectKind } from '../core/moderation.js';
import { noticesFor } from '../core/notices.js';
import { releasesBy } from '../core/releases.js';
import { esc, lit, unb64url, ago, until, shortDay, nameOf, firstName, ico, forgeIco, skyIco, lifeIco, face, drops, pathOf, plantPic, avatarFallback, tip, tipLink, toggleTip, pasteField, pasteInto, PASTE_REFUSED, canShare, shareText } from './bits.js';
import { createPoster } from './post.js';
import { createFeedback } from './feedback.js';
import { openWelcome, shouldWelcome, anyMessages, openMessages, shouldAskMessages } from './welcome.js';
import { hasAgreed, agreement, rememberAgreement, openAgree } from './agree.js';
import { confirmBox } from './confirm.js';
import { agreedIn, agreementNow, recordAgreement } from '../core/agreement.js';
import { LEGAL } from '../core/legal.js';
import { openSend, openPasted, pasteWords, sendSummary, dayChoices, webTarget } from './send.js';
import { openTurnIn } from './turnin.js';
import { headSk, boardSk, seedSk, personSk, gardenSk, meSk, listSk, activitySk, settingsSk } from './skeleton.js';
import { known, reroute } from '../core/route.js';
import { still as stillNow, snapshot, settle, glide, draw } from './motion.js';

export { pathOf };

export function createRainshare({ root, base = '/', host }){
  const S = {
    source: null, view: null, sub: '',
    board: null, boardAt: 0, loading: false, error: null, shown: [], pick: null, sheet: false,
    mine: null, prefs: null, prefsLocal: false, prefsUnread: false, follows: undefined, garden: null, buds: null, seed: null, seedErr: null, unlinked: null, launch: null, handBack: null, handKind: null, again: null, other: null, form: null, drafts: {},
    pull: null,          // the pull request form for the ask on screen: { uri, loading, choices, error }
    circle: undefined,   // your Tangled vouch circle (../core/vouch.js): undefined until asked for, null if there's none to show
    vouching: null,      // who a vouch is being written for: { did, evidence }
    accepting: null,     // the delivery whose Accept form is open, on an ask of your own
    grew: null,          // what's grown in your garden since you last looked: said once, on the board
    fresh: null,         // the same, once it's been said: marked "New" in your garden for the rest of the visit
    from: 'anyone',      // whose asks the board shows (FROM in ../core/ties.js): anyone, mutuals, people you follow, …
    sort: null,          // how the board is sorted (SORTS in ../core/rank.js), as picked in this browser; null for the usual one
    show: 'all',         // which open asks the board shows: 'all', or 'free' (nobody's on it yet)
    where: 'all',        // where the board's asks are from: 'all', 'public', or one group's DID (its members-only board)
    group: null,         // the group whose page this is (group/<who>): { who, loading } until it's found, then ../core/source.js's group()
    known: {},           // by DID: which of the people you follow on Bluesky follow them ('loading' while asked)
    reply: null,         // the comment a reply is being written to: its URI, while the reply form is open
    toTalk: null,        // the ask whose page is being opened scrolled to its comments (from "Comments" on the board)
    admin: null,         // the moderation page, for @rainshare.dev: { list, about, error, loading }
    found: null,         // what was looked up there to hide: { subject, about, error }
    modding: null,       // what a hide form is open for: { subject, reason, note }
    moment: null,        // something that just happened to an ask, for its next drawings to play: { uri, what, at } (see moment())
    freshComment: null,  // the comment you just posted, lit for a moment: { key, at }
    talk: null,          // comments read for the bell in the bar (../core/notices.js): on your asks, and the ones you're helping with or talking on
    open: {}   // which optional parts are showing (the turn-in's details, the comment form…), so a redraw leaves them be
  };
  const signedIn = () => !!S.source?.signedIn;
  const viewer = () => S.source?.viewer || null;
  const href = sub => sub ? base.replace(/\/$/, '') + '/' + sub : base;
  const go = (sub, o) => host.navigate(href(sub), o);
  const toast = m => host.toast(m);
  const title = t => host.onTitle?.(t);
  const me = () => ({ did: viewer(), profile: S.mine?.merged || {} });
  const self = () => S.source?.me || S.mine?.person || knownPerson(viewer()) || { did: viewer() };

  /* ---------- small pieces ---------- */
  const a = (sub, inner, cls = '') => `<a href="${esc(href(sub))}" data-rs-go="${esc(sub)}" class="${cls}">${inner}</a>`;
  // Where the links to the board lead, and whether it's sitting under the host's landing now.
  const BOARD_AT = host.landing ? 'board' : '';
  const isBoard = sub => !sub || sub === 'board';
  const underLanding = () => !!host.landing && !S.sub;
  const back = () => a(BOARD_AT, `${ico('back')}Back to the board`, 'rs-back');
  // Nothing's at an address, or what was there is gone: said plainly, with the ways on from it.
  const nothingHere = (what, more = '') => `${back()}<div class="rs-empty rs-need"><p>${what}</p><div class="rs-row">${a(BOARD_AT, 'Go to the board', 'rs-btn rs-primary')}${more}</div></div>`;
  // Someone who followed a link here from somewhere else hasn't seen the landing. Signed out,
  // an ask's page and a person's page say in a line what this place is, with the way to the rest.
  // (Before the page knows who's looking, the host says whether there's a sign-in to wait for.)
  const newHere = (more = '') => (S.source ? signedIn() || S.source.demo : !host.visitor) ? '' : `<aside class="rs-note rs-newhere">${ico('drop')}<span><b>${lit('New to Rainshare?')}</b> People post ideas and projects they want help with, and others direct their own AI agent to do the work, on their own plan.${more ? ' ' + esc(more) : ''}</span>${host.brand === 'rainshare' ? a('', 'How it works', 'rs-link') : ''}</aside>`;
  // A screen that's only for someone signed in says so once, with the way in beside it.
  const needSignIn = what => `${back()}<div class="rs-empty rs-need"><p>${what}</p>${host.signIn ? '<button class="rs-btn rs-primary" type="button" data-rs-act="signin">Sign in</button>' : ''}</div>`;
  const seg = (name, opts, value) => `<div class="rs-seg" role="group" data-rs-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === value}">${esc(l)}</button>`).join('')}</div>`;
  const toggles = (name, opts, values) => `<div class="rs-toggles" data-rs-toggles="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${(values || []).includes(v)}">${esc(l)}</button>`).join('')}</div>`;
  function plain(e){
    const say = {
      NotSignedIn: 'Sign in first.',
      ScopeMissingError: 'Your sign-in is from before Rainshare needed this. Sign out and in again.',
      NoSpaces: 'Your account’s server doesn’t support private spaces yet, so private ones stay closed to you.',
      NoBoard: 'That group doesn’t have Rainshare yet.',
      NotYours: 'Only the person who asked can do that.',
      Timeout: 'The network took too long to answer. Try again.',
      Forbidden: 'Your role in that group doesn’t allow it.'
    }[e?.name];
    return esc(say || e?.message || 'Something went wrong. Try again in a moment.');
  }
  const plainText = e => { const d = document.createElement('div'); d.innerHTML = plain(e); return d.textContent; };
  const decode = s => { try { return decodeURIComponent(s); } catch (_) { return s; } };
  // Browsers can refuse to copy once a moment has passed since the click (Safari, after the
  // network has been asked something), so whoever calls this can say what to do instead.
  // `btn`, the button pressed, if there was one, says "Copied" for a moment too, with a tick.
  function copy(text, what = 'Copied', instead = 'Couldn’t copy it. Select it and copy it yourself.', btn = null){
    const done = () => { toast(what); copied(btn); };
    try { navigator.clipboard.writeText(text).then(done, () => toast(instead)); } catch (_) { toast(instead); }
  }
  // Copying what's only known once something's been written (saying you're on it changes the
  // prompt). Safari copies only during the press itself, so the copy starts then, with the text to
  // come (a ClipboardItem holding a promise); where that can't be done, it's copied once the text
  // is ready, which may be refused. Gives back whether it was copied.
  function copyLater(text){
    const cb = globalThis.navigator?.clipboard, later = () => text.then(t => cb.writeText(t)).then(() => true, () => false);
    text.catch(() => {});
    try {
      if (cb?.write && typeof ClipboardItem === 'function') return cb.write([new ClipboardItem({ 'text/plain': text.then(t => new Blob([t], { type: 'text/plain' })) })]).then(() => true, later);
    } catch (_) {}
    return cb?.writeText ? later() : Promise.resolve(false);
  }
  function copied(btn){
    if (!btn?.isConnected || !btn.classList.contains('rs-btn')) return;
    clearTimeout(btn._rsCopied);
    if (btn.dataset.rsWas == null) { btn.dataset.rsWas = btn.innerHTML; btn.style.minWidth = `${btn.offsetWidth}px`; }
    btn.classList.add('rs-copied'); btn.innerHTML = `${ico('check')}Copied`;
    draw(btn.querySelector('svg'));
    btn._rsCopied = setTimeout(() => {
      if (!btn.isConnected) return;
      btn.innerHTML = btn.dataset.rsWas; delete btn.dataset.rsWas;
      btn.style.minWidth = ''; btn.classList.remove('rs-copied');
    }, 1800);
  }
  // Something that just happened to an ask, played the next few times it's drawn (.rs-moment in
  // ./rainshare.css): you said you're on it ('take'), it was turned in ('turnin'), or it was
  // accepted or marked done ('accept'). Each drawing picks up from how long ago it was, so one
  // that comes a moment later (the forge answering, say) carries on rather than starting over.
  const MOMENT = 2600;
  const mark = (uri, what) => { S.moment = { uri, what, at: Date.now() }; };
  function moment(it, ...whats){
    const m = S.moment;
    if (!m || m.uri !== it?.uri || (whats.length && !whats.includes(m.what)) || stillNow()) return null;
    const since = Date.now() - m.at;
    return since > MOMENT ? null : { what: m.what, since: -since };
  }
  // A tick that draws itself, for a moment's note.
  const tickIco = () => ico('check').replace('<path ', '<path class="rs-draw" pathLength="1" ');
  // Accepted just now: a small cloud rains on the plant, the plant it was fades, and the one it's
  // grown into comes up in its place (.rs-rained).
  const CLOUD = '<svg viewBox="0 0 80 48" aria-hidden="true"><path d="M22 44a14 14 0 0 1 1-28 19 19 0 0 1 35-6 16 16 0 0 1 18 34z"/></svg>';
  function rained(pic, m, { was, now, px, key }){
    const fall = Array.from({ length: 12 }, (_, i) => `<i style="left:${6 + (i * 37) % 88}%;--rs-d:${220 + i * 55 + (i % 3) * 25}ms"></i>`).join('');
    return `<span class="rs-rained" style="--rs-since:${m.since}ms;--rs-plant:${px}px">${pic}${was && was !== now ? plantPic(was, px, { key, cls: 'rs-was' }) : ''}<span class="rs-shower" aria-hidden="true">${CLOUD}${fall}</span></span>`;
  }
  // The whole seed as Markdown (the brief an agent gets), for pasting into any agent's session.
  // (What it copies is the prompt: the asker's words in full, inside Rainshare's rules for an agent.
  // It's only offered signed out, where there's no "Direct my agent": signed in, that's the one way to
  // get the prompt, so there aren't two buttons that both copy it.)
  const mdBtn = (it, cls = 'rs-quiet') => `<button class="rs-btn ${cls}" type="button" data-rs-md="${esc(it.uri)}">${ico('copy')}Copy the prompt</button>`;
  // A forecast that ran out (its "until" has passed) isn't shown as if it were still true.
  // (Older CLIs saved a bare date as midnight UTC, so that's read as the end of that date.)
  const endsAt = until => { const t = Date.parse(until); return /T00:00(:00(\.0+)?)?Z$/.test(String(until)) ? t + 86400e3 : t; };
  const forecastOf = p => p?.forecast?.level && !(endsAt(p.forecast.until) < Date.now()) ? FORECAST.find(f => f[0] === p.forecast.level) : null;
  const isOpen = it => !it.value?.state || it.value.state === 'open';
  // The note that Rainshare is early, shown on the board until it's dismissed (in this browser only).
  const STAGE_SEEN = 'rs:stage-seen:' + STAGE;
  let stageDismissed = false;
  const stageSeen = () => { if (stageDismissed) return true; try { return localStorage.getItem(STAGE_SEEN) === '1'; } catch (_) { return false; } };
  const myTake = it => (it.takes || []).find(t => t.repo === viewer());
  const mySetup = () => S.mine?.merged?.setups?.[0] || null;
  // Where a seed stands for whoever's looking (../core/status.js), and the brief made for them.
  const stand = it => standing(it, { viewer: viewer(), asker: firstName(it.author) });
  // Whether the board has put it away, under "Archived" (../core/archive.js), and since when whoever asked has left it.
  const shelved = it => isOpen(it) && !it.hidden && archived(it);
  const quietSince = it => { const t = askerLast(it); return Number.isFinite(t) ? shortDay(new Date(t).toISOString()) : ''; };
  // Your GitHub username, from your settings: the Claude app opens your fork, the prompt names it,
  // and the pull requests you open are spotted for you to turn in.
  const myGithub = () => githubLogin(S.prefs?.github);
  const briefFor = it => brief(it, { viewer: viewer(), github: myGithub() });
  const launchersFor = it => launchers(it, { viewer: viewer(), github: myGithub() });
  // What's in the way of starting on one, said to a person rather than to an agent.
  function heed(it, st){
    const who = firstName(it.author), forge = FORGE_NAMES[describeSubject(it.value?.subject)?.forge] || 'the forge';
    const others = (it.takes || []).filter(t => t.repo !== viewer()).map(t => nameOf(t.author));
    return {
      'on-it': `${join(others)} ${others.length > 1 ? 'are' : 'is'} already on it. Check with them before you direct your agent, so it isn’t done twice.`,
      'turned-in': st.idea ? 'Someone has already built a version of this. Look at theirs first. Another only helps if it’s different.'
        : 'There’s already a pull request for this. Look it over first. A second one only helps if that one has stalled.',
      // (One turned in here is accepted; one that only mentions it leaves nothing to accept, so the ask is marked done.)
      merged: st.deliveries.some(x => x.state === 'merged') ? `A pull request for this has been merged, so it’s probably done. It’s waiting for ${who} to accept it.`
        : `A pull request that mentions this was merged on ${forge}, so it’s probably done. It’s waiting for ${who} to mark it done.`,
      'issue-closed': `The issue has been closed on ${forge}. Ask ${who} before starting: it may be done, or no longer wanted.`
    }[st.verdict] || '';
  }
  // The same, as the question when it turns up only as you go to start.
  const heedTitle = st => ({ merged: 'This may be done already', 'issue-closed': 'The issue has been closed', 'on-it': 'Someone’s already on it',
    'turned-in': st.idea ? 'Someone’s already built one' : 'There’s already a pull request' })[st.verdict] || 'Before you start';
  const heedNote = (it, st) => st && !st.clear && heed(it, st) ? `<p class="rs-note rs-heed">${ico('person')}<span>${esc(heed(it, st))}</span></p>` : '';
  // What Rainshare's checks found in an ask (../core/scan.js), said to whoever's deciding whether
  // to direct their agent, with the words that set each one off. Whoever asked sees it too, so an
  // honest ask that trips one can be reworded.
  function cautionNote(it){
    const list = concerns(it?.value);
    if (!list.length) return '';
    const mine = it.repo === viewer();
    const head = mine ? 'Rainshare’s checks flagged something in your ask.' : 'Have a look before you direct your agent.';
    const lead = mine ? 'Helpers see a note like this one, and their agents are told about it in the prompt. If it’s a false alarm, rewording what’s quoted usually clears it.'
      : 'Rainshare’s checks found something in this ask that’s often used to misuse an agent. They’re rough: they miss some tricks, and an honest ask can trip one. Your agent is told about it in its prompt as well.';
    return `<div class="rs-note rs-caution${alarming(list) ? ' rs-alarm' : ''}">${ico('shield')}<div><p><b>${esc(head)}</b> ${esc(lead)}</p>
      <ul>${list.map(c => `<li>${esc(c.said)}${c.quote ? ` <span class="rs-muted">Found: <code>${esc(c.quote)}</code></span>` : ''}</li>`).join('')}</ul></div></div>`;
  }

  // Before someone's first job on someone else's ask, or their own first ask (./agree.js): a
  // short note on what to keep in mind, and agreeing to the terms. `kind` is which: 'help' or
  // 'ask'. Resolves true when they may go on: at once if they've agreed before, on this browser
  // or anywhere else as this account (their settings say so), or in the example circle, where
  // nothing is real.
  const agreed = () => hasAgreed() || !!agreedIn(S.prefs);
  const agreeFirst = (kind = 'help') => S.source?.demo || agreed() ? Promise.resolve(true)
    : openAgree({ href, kind }).then(ok => { if (ok) writeDownAgreement(); return ok; });
  // Writing an agreement down where it lasts (../core/agreement.js): in their own settings, and
  // in Rainshare's ledger. It's done when someone agrees, and looked at again when someone signs
  // in: they may have agreed here before signing in, or somewhere else as this account, or the
  // ledger may not have answered last time. Each account is tried once a visit, in the
  // background, and nothing waits on it. (The ledger is for the real site: a preview or a
  // development copy writes the settings and leaves the ledger be.)
  const onSite = () => typeof location !== 'undefined' && location.origin === SITE;
  const triedFor = new Set();
  function writeDownAgreement(){
    const source = S.source, did = viewer();
    if (!signedIn() || source.demo || !source.savePreferences) return;
    const theirs = agreedIn(S.prefs);
    // Agreed somewhere else as this account: this browser knows now.
    if (theirs && !hasAgreed()) rememberAgreement({ at: theirs.agreedAt });
    const mine = agreement();
    if (!mine || triedFor.has(did)) return;
    const done = (mine.logged || []).includes(did);
    if (theirs && (done || !onSite())) return;
    triedFor.add(did);
    const at = Date.parse(mine.at) || Date.now();
    recordAgreement(source, { at, via: 'web', ledger: onSite() }).then(r => {
      if (r.saved && S.source === source && !agreedIn(S.prefs)) S.prefs = prefsRecord({ terms: agreementNow(at) }, S.prefs);
      if (r.logged) rememberAgreement({ at: mine.at, logged: [...(agreement()?.logged || []), did] });
    }, e => console.warn('rainshare agreement', e));
  }

  /* ---------- moderation (../core/moderation.js), for @rainshare.dev ---------- */
  const moderating = () => !!S.source?.moderation;
  const reasonLine = d => [reasonName(d.reason), d.note].filter(Boolean).join(': ');
  // Hiding something: why (a reason, and a note that's public), and a button. It opens where its
  // button was pressed, and one at a time.
  function hideForm(subject, what){
    const m = S.modding?.subject === subject ? S.modding : null;
    if (!m) return '';
    const pick = m.reason || (subjectKind(subject) === 'comment' ? 'abuse' : 'unsafe');
    return `<form class="rs-form rs-hideform" data-rs-form="hide"><input type="hidden" name="subject" value="${esc(subject)}">
      <p><b>Hide ${esc(what)}</b> for everyone: from the board, its page and comments, the CLI and MCP server, and link previews.${isAccount(subject) ? ' Everything this account writes on Rainshare goes, now and later.' : ''}</p>
      <fieldset class="rs-reasons"><legend>Why</legend><div class="rs-reason-list">${REASONS.map(([v, l, d]) => `<label class="rs-reason"><input type="radio" name="reason" value="${v}"${pick === v ? ' checked' : ''}><span><b>${esc(l)}</b><small>${esc(d)}</small></span></label>`).join('')}</div></fieldset>
      <label>A note <small>(optional, and public, like the rest of the record)</small><input name="note" maxlength="300" value="${esc(m.note || '')}" autocomplete="off"></label>
      <div class="rs-row"><button class="rs-btn rs-primary rs-hide-btn" type="submit">${ico('shield')}Hide it</button><button class="rs-link" type="button" data-rs-act="mod-cancel">Cancel</button></div>
    </form>`;
  }
  const hideBtn = (subject, label, reason) => `<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-mod="${esc(subject)}"${reason ? ` data-rs-reason="${esc(reason)}"` : ''}>${ico('shield')}${esc(label)}</button>`;
  const unhideBtn = subject => `<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-unhide="${esc(subject)}">Unhide</button>`;
  // What's said where something is hidden: to whoever it's about, to @rainshare.dev, and on an
  // ask's page that someone else followed a link to.
  function hiddenNote(d, { whose, what }){
    const why = esc(reasonLine(d));
    if (moderating()) return `<div class="rs-note rs-bad rs-hidden-note">${ico('shield')}<span><b>Hidden by Rainshare</b> ${esc(ago(d.createdAt))}. ${why}.</span>${unhideBtn(d.subject)}</div>`;
    if (whose === 'yours') return `<p class="rs-note rs-bad rs-hidden-note">${ico('shield')}<span><b>Rainshare has hidden ${esc(what)}</b> from everyone else. ${why}. If you think that’s a mistake, say so to @rainshare.dev on Bluesky.</span></p>`;
    return `<p class="rs-note rs-bad rs-hidden-note">${ico('shield')}<span>Rainshare has hidden ${esc(what)}. ${why}.</span></p>`;
  }
  const fitBox = f => `<div class="rs-fitbox">${drops(f.level)}<p><b>${esc(f.label)} for you.</b> ${esc(f.why)}</p></div>`;
  function shareUrl(it){
    const page = pageOf(it), sq = it.value || {};
    if (it.space || it.example || !page) return null;
    return `https://bsky.app/intent/compose?text=${encodeURIComponent(it.repo === viewer() ? `Got rain to spare? I’m asking for help with ${aNoun(sq)} on @${HANDLE}: “${sq.title}” ${page}` : `Got rain to spare? Someone on @${HANDLE} is asking for help with ${aNoun(sq)}: “${sq.title}” ${page}`)}`;
  }
  // Thanking whoever helped, on Bluesky: it names them and Rainshare, and links to the ask
  // here, whose preview shows the garden, rather than to the pull request.
  function thankUrl(it, h){
    const sq = it.value || {}, page = pageOf(it), handle = h?.author?.handle, setup = setupText(h?.setup);
    if (!handle || !page || it.example) return null;
    return `https://bsky.app/intent/compose?text=${encodeURIComponent(`Thank you @${handle} for ${setup ? `sending ${setup} to help` : 'helping'} with my ${nounOf(sq)} “${sq.title}” on @${HANDLE} ${page}`)}`;
  }
  // Public ones share on Bluesky; private and example ones copy their link (which only works
  // for people who can see them anyway).
  const shareBtn = (it, label = 'Share', cls = 'rs-btn rs-quiet') => {
    const u = shareUrl(it);
    return u ? `<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">${label}</a>`
      : `<button class="${cls}" type="button" data-rs-copy-text="${esc(location.origin + href(pathOf(it)))}">Copy link</button>`;
  };
  // What the person who asked can do with their ask that isn't the next step, kept under ⋯ in
  // its top corner: share it (unless nobody's on it yet, when that's the next step, in the card),
  // a note to paste on an issue Rainshare can't comment on, closing or reopening it, deleting it.
  function ownerMenu(it, { open, d }){
    const sq = it.value || {}, page = pageOf(it), fresh = open && !activeTakes(it).length && !(it.deliveries || []).length;
    const tell = open && page && d?.issue && !it.example && !writableForge(sq.subject)
      ? `<button type="button" data-rs-copy-text="${esc(`I’ve posted this on Rainshare, for anyone who’d like to direct their agent to work on it: ${page}`)}" data-rs-copied="Copied. Paste it as a comment on the issue.">Copy a note for the issue</button>` : '';
    const items = [
      fresh ? '' : shareBtn(it, 'Share on Bluesky', ''),
      tell,
      open ? '<button type="button" data-rs-act="close">Close it</button>' : '<button type="button" data-rs-act="reopen">Reopen it</button>',
      '<button type="button" class="rs-danger" data-rs-act="delete">Delete</button>'
    ].filter(Boolean);
    return `<details class="rs-more"><summary aria-label="More for this ${esc(nounOf(sq))}" title="More">${ico('more')}</summary><div class="rs-menu">${items.join('')}</div></details>`;
  }

  /* ---------- loading ---------- */
  // A board on screen is redrawn only if what came back differs from what's showing, so a
  // look across the network in the background moves nothing on the page.
  const boardSig = b => JSON.stringify([b?.notes, (b?.items || []).map(it => [it.uri, it.cid, it.value, it.author, it.profile, it.rel, it.ties, it.hidden, (it.takes || []).map(t => t.uri), (it.deliveries || []).map(d => d.uri)])]);
  // (After you write something, the board is marked out of date rather than thrown away, so the
  // names on the page you're on stay known until the new one arrives.)
  async function loadBoard(force){
    if (!S.source) return;
    if (S.loading && !force) return S.loading;
    if (!force && S.board && Date.now() - S.boardAt < 60e3) return;
    const was = S.board ? boardSig(S.board) : null, erred = !!S.error;
    S.error = null;
    // (What the forge said about each ask a little while ago goes onto the new copies, so the board's drawn knowing it.)
    S.loading = S.source.board({ force }).then(b => { b?.items?.forEach(recall); S.board = b; S.boardAt = Date.now(); }, e => { S.error = e; console.warn('rainshare board', e); })
      .finally(() => {
        S.loading = null;
        if ((S.view === 'board' || S.view === 'group' || S.view === 'person' || S.view === 'admin') && (S.error || erred || boardSig(S.board) !== was)) render();
        // The host hears what's open on the board (null if it couldn't be read): rainshare.dev's
        // landing points down to it with the faces of whoever's asking.
        // (Not what's archived: it doesn't need anyone.)
        host.onBoard?.(S.board ? boardItems().filter(it => !shelved(it)) : null);
        // And the bell in its bar hears what's happened, from the same reads.
        tellNotices(); loadTalk();
      });
    if (S.view === 'board' && (!S.board || erred)) render();
    return S.loading;
  }
  // There's no button to check again: coming back to the board, or to its browser tab, does it
  // (at most once a minute).
  globalThis.document?.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    // (Back after a while away, what's new is told from what the board had when you left.)
    if (hiddenAt && Date.now() - hiddenAt > AWAY) beforeFor = null;
    hiddenAt = 0;
    if (document.visibilityState !== 'visible' || root.closest('[hidden]')) return;
    if (S.view === 'board') loadBoard();
    if (signedIn() && Date.now() - gardenAt > 5 * 60e3) loadGarden();
    // (Wherever you are, the bell in the bar is brought up to date after a couple of minutes away.)
    bellCheck(NOTICES_AGAIN);
  });
  /* ---------- the bell in the host's bar: what's happened on your asks and your work ---------- */
  // Worked out from the board (../core/notices.js), so it's read once you're signed in, whatever
  // you're looking at, and again every few minutes while the page is on screen, or when you come
  // back to it. Comments aren't on the board: the ones the bell needs are read after it (loadTalk).
  // The host shows it and keeps what's been seen; this hands it what there is:
  //   { viewer, list, loading, error, demo }: `list` from noticesFor; `loading` while the board,
  //   or the comments after it, are still being read for the first time; `error` if the board
  //   couldn't be read, so there's only the release notes to show.
  const NOTICES_AGAIN = 2 * 60e3, NOTICES_EVERY = 5 * 60e3;
  let talking = null, talkAt = 0, bellAt = 0;
  // (Counted from the last try as well as the last board read, so a network that isn't answering is asked no more often.)
  function bellCheck(gap){
    if (!signedIn() || Date.now() - Math.max(S.boardAt, bellAt) < gap) return;
    bellAt = Date.now(); loadBoard();
  }
  function tellNotices(){
    if (!host.onNotices) return;
    const who = signedIn() ? viewer() : null;
    host.onNotices({
      viewer: who, demo: !!S.source?.demo,
      list: noticesFor(who, { items: who && S.board ? S.board.items : [], comments: S.talk || [] }),
      loading: !!who && ((!S.board && !S.error) || (!!S.source?.commentsFor && !S.talk && !!talking)),
      error: !!who && !S.board && !!S.error
    });
  }
  function loadTalk(){
    if (!signedIn() || !S.board || !S.source.commentsFor || talking || Date.now() - talkAt < 60e3) return;
    const src = S.source, me = viewer(), when = x => String(x.value?.updatedAt || x.value?.createdAt || '');
    const latest = list => [...list].sort((a, b) => when(b).localeCompare(when(a))).map(x => x.uri);
    const mine = latest(S.board.items.filter(it => it.repo === me && !it.space));
    const helping = latest(S.board.items.filter(it => it.repo !== me && !it.space && [...(it.takes || []), ...(it.deliveries || [])].some(r => r.repo === me)));
    talking = src.commentsFor(me, { asks: [...mine.slice(0, 12), ...helping.slice(0, 8)] })
      .then(c => { if (S.source === src) { S.talk = c; talkAt = Date.now(); } }, e => { console.warn('rainshare comments for the bell', e); if (S.source === src) S.talk ||= []; })
      .finally(() => { talking = null; if (S.source === src) tellNotices(); });
    tellNotices();
  }
  globalThis.setInterval?.(() => { if (globalThis.document?.visibilityState === 'visible') bellCheck(NOTICES_EVERY); }, 60e3)?.unref?.();
  // What you've watered: worked out once you're known, and again when you come back to the tab
  // a while later, since a plant grows when someone else accepts your work. Anything new since
  // you last looked is said once, on the board (grewNote).
  let gardenAt = 0;
  function loadGarden(){
    if (!signedIn() || !S.source.gardenOf) { S.garden = null; return; }
    const src = S.source; gardenAt = Date.now();
    src.gardenOf(viewer()).then(g => { if (S.source !== src) return; S.garden = g; noticeGrowth(g); }, e => { console.warn('rainshare garden', e); S.garden = []; })
      .then(() => { if (S.source === src && (S.view === 'board' || S.view === 'me')) rerender(); });
  }
  // Your buds (merged, not accepted yet) are only asked after for your own pages: the forge is asked about each.
  function loadBuds(){
    if (!signedIn() || !S.source.buddingOf || S.buds) return;
    const src = S.source;
    src.buddingOf(viewer()).then(b => { if (S.source !== src) return; S.buds = b; if (S.view === 'me') rerender(); }, () => { S.buds = []; });
  }
  // Which plants you've already seen, in this browser. The first time there's no list, so
  // everything already there is taken as seen: only what grows after that is news.
  const SEEN = () => 'rs:garden-seen:' + viewer();
  function noticeGrowth(g){
    let seen = null;
    try { seen = JSON.parse(localStorage.getItem(SEEN()) || 'null'); } catch (_) {}
    if (!Array.isArray(seen)) { markSeen(g); S.grew = []; return; }
    S.grew = (g || []).filter(x => !seen.includes(x.uri));
  }
  function markSeen(g){ try { localStorage.setItem(SEEN(), JSON.stringify((g || []).map(x => x.uri).slice(0, 500))); } catch (_) {} }
  // Once said (on the board, or by opening your own garden), it's seen: marked "New" for the rest of this visit.
  function grewSeen(){
    if (!S.grew?.length) return;
    S.fresh = new Set([...(S.fresh || []), ...S.grew.map(x => x.uri)]); S.grew = [];
    markSeen(S.garden);
  }
  // On the board, once: what grew since you last looked, with the plant it grew into, who
  // accepted it, and what they said.
  function grewNote(){
    const g = signedIn() ? S.grew || [] : [];
    if (!g.length) return '';
    const one = g[0], said = one.thanks ? ` ${esc(firstName(one.author))} said: “${esc(one.thanks)}”` : '';
    const names = g.length > 3 ? [...g.slice(0, 2).map(x => `“${x.title}”`), `${g.length - 2} more`] : g.map(x => `“${x.title}”`);
    const text = g.length === 1 ? `<b>${esc(firstName(one.author))} accepted your work on “${esc(one.title)}”.</b> It’s grown in your garden.${said}`
      : `<b>${g.length} things you helped with were accepted:</b> ${esc(join(names))}. They’ve grown in your garden.`;
    return `<div class="rs-note rs-on rs-grew" role="status">${plantPic(one.picture || one.stage, 44, { key: one.uri, cls: 'rs-grow' })}
      <span>${text}</span>
      <div class="rs-row">${a('profile/' + viewer(), 'See your garden', 'rs-link')}<button class="rs-link" type="button" data-rs-act="grew-seen">Got it</button></div></div>`;
  }
  // A garden, drawn: a line counting what's grown, and a plant for each one, named, with whose it
  // was, each opening its ask. Buds come after, paler, saying who they're waiting on; they aren't
  // counted. (What happened with each, and what was said, is in the list of what they've been doing.)
  function gardenBlock(garden, whose, { buds = null, fresh = null } = {}){
    if (!garden) return gardenSk();
    const yours = whose === 'You', all = [...garden, ...(buds || [])];
    const said = garden.length ? `${esc(whose)}${yours ? '’ve' : ' has'} helped with ${esc(wateredText(garden))}.`
      : buds?.length ? 'Nothing’s been accepted yet.'
        : yours ? 'Nothing yet. What gets done with your help grows here.' : `${esc(whose)} hasn’t helped with anything yet.`;
    if (!all.length) return `<div class="rs-panel"><p class="rs-muted">${said}</p></div>`;
    return `<div class="rs-panel rs-gardenbox"><p>${said}</p>
      <ul class="rs-garden">${all.map(g => plotTile(g, { fresh: !!fresh?.has(g.uri) && !g.budding })).join('')}</ul></div>`;
  }
  const askerWord = g => g.repo === viewer() ? 'you' : firstName(g.author);
  function plotTile(g, { fresh }){
    const name = g.shared ? g.title : 'Shared with fewer people';
    const sub = [!g.shared ? '' : g.budding ? `Waiting on ${askerWord(g)}` : `For ${askerWord(g)}`, fresh ? 'new' : ''].filter(Boolean).join(' · ');
    const inner = `${plantPic(g.picture || g.stage, 76, { key: g.uri, cls: fresh ? 'rs-grow' : '' })}<span class="rs-plot-name">${esc(name)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    const cls = 'rs-plot' + (g.budding ? ' rs-bud' : '');
    // (One that isn't shared with whoever's looking is a plant and nothing more: there's nowhere to go.)
    if (!g.shared) return `<li><span class="${cls}">${inner}</span></li>`;
    const label = g.budding ? `${g.title}: merged, waiting on ${askerWord(g)} to accept it` : g.title;
    return `<li><a class="${cls}" href="${esc(href(pathOf(g)))}" data-rs-go="${esc(pathOf(g))}" title="${esc(label)}">${inner}</a></li>`;
  }
  async function loadMine(force){
    if (!signedIn()) { S.mine = null; S.prefs = null; return; }
    await Promise.all([
      S.source.profileOf(viewer(), { force }).then(m => { S.mine = m; }, e => { console.warn('rainshare profile', e); S.mine = { merged: null, hidden: [], groups: [], unread: true }; }),
      loadPrefs()
    ]);
    writeDownAgreement();
  }
  /* ---------- your settings: how "Direct my agent" works for you (./send.js) ---------- */
  // Kept in your account (dev.rainshare.preferences), and in this browser as well: a sign-in
  // from before Rainshare had settings isn't allowed to write them to your account, and they
  // work here all the same. Whichever copy was saved last is the one used.
  const PREFS_KEY = () => 'rs:prefs:' + viewer();
  const localPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY()) || 'null'); } catch (_) { return null; } };
  const savedAt = r => String(r?.updatedAt || r?.createdAt || '');
  async function loadPrefs(){
    if (!signedIn()) { S.prefs = null; S.prefsUnread = false; return; }
    // (One your server didn't give isn't the same as none: it's not asked about messages over it.)
    let unread = false;
    const local = localPrefs(), rec = S.source.preferences ? await S.source.preferences().catch(() => { unread = true; return null; }) : null;
    S.prefs = rec && savedAt(rec) >= savedAt(local) ? rec : local;
    S.prefsLocal = !!local && S.prefs === local && savedAt(local) > savedAt(rec);
    S.prefsUnread = unread;
  }
  /**
   * Save your settings ({ send }, { notify } or { github }). Says 'saved', or 'local' when only
   * this browser could keep it. (Every message choice is said, ticked or not, so a copy in your
   * account that's older than this one can't tick one again.)
   */
  async function savePrefs(change){
    const next = prefsRecord(change, S.prefs);
    S.prefs = next;
    try { localStorage.setItem(PREFS_KEY(), JSON.stringify(next)); } catch (_) {}
    try { await S.source.savePreferences?.({ send: next.send, notify: messagesOf(next.notify), github: next.github || '' }); S.prefsLocal = false; return 'saved'; }
    catch (e) { console.warn('rainshare preferences', e); S.prefsLocal = true; return 'local'; }
  }
  /* ---------- messages from @rainshare.dev, and following it so they reach you ---------- */
  // Bluesky only lets accounts you follow message you (unless you've changed that), so switching
  // messages on follows @rainshare.dev for you. A sign-in from before Rainshare asked to can't, and
  // is pointed to Bluesky instead. Switching them off never unfollows.
  const canFollow = () => signedIn() && !!S.source.followRainshare && (host.canFollow?.() ?? true);
  // Whether you follow it: undefined until asked, 'loading', true, false, or null if Bluesky didn't say.
  function loadFollows(){
    const src = S.source;
    if (!signedIn() || !src.followsRainshare || S.follows !== undefined) return;
    S.follows = 'loading';
    src.followsRainshare().then(f => f, () => null).then(f => { if (S.source !== src) return; S.follows = f; if (S.view === 'settings') rerender(); });
  }
  /** Follow @rainshare.dev, unless you do. Says 'followed', 'already', or 'couldnt'. */
  async function followUs(){
    if (!canFollow()) return 'couldnt';
    try { const r = await S.source.followRainshare(); S.follows = true; return r?.followed ? 'followed' : 'already'; }
    catch (e) { console.warn('rainshare follow', e); return 'couldnt'; }
  }
  /**
   * Save which messages you'd like, and with any on, follow @rainshare.dev. Says { saved, follow }:
   * `saved` as savePrefs has it, and `follow` as followUs does (null with none on).
   */
  async function messagesOn(notify){
    const saved = await savePrefs({ notify });
    return { saved, follow: saved === 'saved' && anyMessages(notify) ? await followUs() : null };
  }
  // What's said once they're saved: `lead` first ("Saved."), then how they'll reach you.
  function heardText({ saved, follow }, lead = 'Saved.'){
    if (saved !== 'saved') return 'Saved in this browser only: sign out and in again for messages';
    if (follow === 'followed') return `${lead} You follow @${HANDLE} now, so its messages can reach you.`;
    if (follow === 'couldnt') return `${lead} Follow @${HANDLE} on Bluesky so its messages can reach you.`;
    return lead;
  }

  // What "Direct my agent" starts with on an ask: your settings, where they suit it. Before
  // there are any, the command for what your profile says you run, and saying you're on it for a
  // day. On a phone there's no terminal to paste a command into, so it starts on the Claude app
  // for someone who runs Claude Code (or pays for Claude), when the ask is on GitHub, and on the
  // prompt ("Any agent") otherwise, whatever the settings say about commands. The other ways are
  // still a press away.
  const phone = () => !!globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
  const runsClaude = () => mySetup()?.harness === 'claude-code' || plansIn(S.mine?.merged).includes('claude');
  function sendStart(it){
    const p = S.prefs?.send || {}, ls = ways(it), has = id => ls.some(w => w.id === id);
    const claudeish = ['web', 'claude', 'cloud'].includes(p.route) || (!p.route && runsClaude());
    const route = phone() ? (has('web') && claudeish ? 'web' : 'brief')
      : has(p.route) ? p.route : pickLauncher(launchersFor(it))?.id || 'brief';
    return { route, claim: p.claim ?? true, days: p.days || TAKE_DAYS_DEFAULT, askEachTime: p.askEachTime ?? true, remember: true };
  }
  const daysOf = () => S.prefs?.send?.days || TAKE_DAYS_DEFAULT;
  // "3 more days", "A week more": the button that gives you more time, by your settings.
  const moreLabel = () => { const d = daysOf(); return d === 1 ? 'A day more' : d === 7 ? 'A week more' : d === 14 ? '2 weeks more' : `${d} more days`; };
  // A take's day, in words ("Tue, Nov 18"), or '' when it hasn't one.
  const dayOf = ms => ms === ms && ms > 0 ? until(new Date(ms).toISOString()) : '';
  // The first time someone signs in, and has no profile yet: what Rainshare is, and the two
  // things to say about yourself (./welcome.js). It's over whatever page they came back to.
  function welcome(){
    if (!shouldWelcome({ source: S.source, mine: S.mine, sub: S.sub })) return;
    const source = S.source;
    let heard = null;   // how switching messages on went, for what's said once the dialog has closed
    openWelcome({
      person: S.mine.bluesky?.did ? S.mine.bluesky : self(),
      // The profile first: that's what the dialog is for, and a failure there is said in it.
      // Messages after it, only if any are ticked, and never in the way of the profile.
      async save(p, notify){
        await source.saveProfile(p);
        heard = anyMessages(notify) && S.source === source ? await messagesOn(notify).catch(e => { console.warn('rainshare messages', e); return null; }) : null;
      },
      async saved(){
        // (With something to say about the messages, that's said; otherwise what's next, as ever.)
        const said = heard ? heardText(heard, 'Saved.') : '';
        toast(said && said !== 'Saved.' ? said : FEATURES.fit ? 'Saved. Your board is sorted to suit you.' : 'Saved. Now pick something to help with.');
        if (S.source !== source) return;
        await loadMine(true); rerender();
      },
      error: plainText,
      canFollow: canFollow()
    });
  }
  // Someone who was past the welcome before it asked about messages from @rainshare.dev, or made
  // their profile without it, is asked about them on their own on their next visit, while they
  // have none on (./welcome.js). Not over another dialog, and not on Settings, where they are.
  function askMessages(){
    if (!shouldAskMessages({ source: S.source, mine: S.mine, prefs: S.prefs, prefsUnread: S.prefsUnread, sub: S.sub })) return;
    const source = S.source;
    let heard = null;
    openMessages({
      did: viewer(),
      async save(notify){
        if (S.source !== source) throw new Error('You’ve signed out since. Sign in and switch them on in Settings.');
        heard = await messagesOn(notify);
      },
      saved(){
        toast(heardText(heard, 'Messages are on.'));
        if (S.source === source && S.view === 'settings') rerender();
      },
      error: plainText,
      canFollow: canFollow()
    });
  }

  /* ---------- the board: a list of short cards, and the one you pick beside them ---------- */
  // Everything still open, in the order picked with Sort (boardOrder in ../core/rank.js). Until
  // something else is picked, signed in it's newest first, with what suits you less further down
  // and what you asked for yourself at the end, marked as yours; signed out, it's newest first.
  // Either way, what's come in since you last looked is at the top, marked new, over a dashed
  // rule. Under all of it, what's been done (doneSection). (What was closed is on the page of
  // whoever asked, and all of yours on your own page, which the board's quiet button leads to.)
  const newest = (a, b) => String(b.value?.createdAt).localeCompare(String(a.value?.createdAt));
  // The sort picked is kept in this browser, so it's still the one next time.
  const SORT_KEY = 'rs:board-sort';
  const savedSort = () => { try { return localStorage.getItem(SORT_KEY) || null; } catch (_) { return null; } };
  const sortChoices = () => sortsFor(signedIn());
  const sortNow = () => (sortChoices().find(o => o[0] === S.sort) || sortChoices()[0])[0];
  // What's new since you last looked: the asks the board had then are kept in this browser (for
  // each account, and for anyone signed out), and whatever's on it now that wasn't is new. That's
  // read once when you arrive, and again when you come back to the tab after a while away, so
  // what was new stays marked new while you're here. The very first time, nothing's new: there's
  // nothing to tell it from. (Your own asks are never new to you.)
  const BOARD_SEEN = () => 'rs:board-seen:' + `${base}:${viewer() || 'anyone'}`;
  const AWAY = 30 * 60e3;
  let before = null, beforeFor = null, markedBoard = null, hiddenAt = 0;
  function lookAgain(){
    beforeFor = BOARD_SEEN(); before = null;
    try { const v = JSON.parse(localStorage.getItem(beforeFor) || 'null'); if (Array.isArray(v)) before = new Set(v); } catch (_) {}
  }
  const isNew = it => !!before && it.repo !== viewer() && !before.has(it.uri);
  function markBoardSeen(items){
    // (Only once it's been on screen: a board drawn out of sight, behind another page, isn't seen.)
    if (!S.board || S.board === markedBoard || !items.length || root.closest('[hidden]')) return;
    markedBoard = S.board;
    let was = [];
    try { was = JSON.parse(localStorage.getItem(BOARD_SEEN()) || '[]'); } catch (_) {}
    try { localStorage.setItem(BOARD_SEEN(), JSON.stringify([...new Set([...items.map(it => it.uri), ...(Array.isArray(was) ? was : [])])].slice(0, 1000))); } catch (_) {}
  }
  function boardOrdered(){
    if (beforeFor !== BOARD_SEEN()) lookAgain();
    // (What Rainshare has hidden is never on the board. Whoever asked sees it on their own page.)
    const open = (S.board?.items || []).filter(it => isOpen(it) && !it.hidden);
    return boardOrder(open, signedIn() ? me() : null, { sort: sortNow(), isNew });
  }
  const boardItems = () => boardOrdered().items;
  // Narrowed to who asked, if you chose to. (Anything but "anyone" is about someone else, so
  // what you asked for is left out of it.)
  const fromWho = (k, it) => it.repo !== viewer() && fromMatches(k, it.ties, word(it.repo));
  const narrowFrom = items => !signedIn() || S.from === 'anyone' ? items : items.filter(it => fromWho(S.from, it));
  // What each choice means, said when you rest on it.
  const FROM_HINT = {
    mutuals: 'Only people you follow who follow you back, on Bluesky or Tangled.',
    following: 'Only people you follow, on Bluesky or Tangled.',
    followers: 'Only people who follow you, on Bluesky or Tangled.',
    vouched: 'Only people you, or someone you vouch for, vouched for on Tangled.'
  };
  const circleWaiting = () => S.circle === undefined || S.circle === 'loading';
  function fromRow(all){
    const opts = FROM.filter(([k]) => k !== 'vouched' || S.source?.vouchCircle);
    return `<div class="rs-from" role="group" aria-label="Who asked" data-rs-glide="from">${opts.map(([k, l]) => {
      const n = k === 'anyone' ? all.length : k === 'vouched' && circleWaiting() ? null : all.filter(it => fromWho(k, it)).length;
      return `<button type="button" data-rs-from="${k}" aria-pressed="${S.from === k}"${FROM_HINT[k] ? ` title="${esc(FROM_HINT[k])}"` : ''}${n === 0 && S.from !== k ? ' class="rs-from-none"' : ''}>${esc(l)}${n == null ? '' : `<span class="rs-from-n" data-rs-count="from-${k}">${n}</span>`}</button>`;
    }).join('')}</div>`;
  }
  function fromEmpty(){
    const said = {
      mutuals: 'None of your mutuals have asked for help here yet.',
      following: 'Nobody you follow has asked for help here yet.',
      followers: 'Nobody who follows you has asked for help here yet.',
      vouched: circleWaiting() ? 'Looking at your Tangled circle…' : S.circle ? 'Nobody your Tangled circle vouched for has asked for help here yet.' : 'Your Tangled circle couldn’t be read just now.'
    }[S.from];
    return `<p class="rs-empty" data-rs-flip="empty">${esc(said)} <button class="rs-link" type="button" data-rs-from="anyone">Show everyone’s</button></p>`;
  }
  // Narrowed to where they stand, if you chose to: nobody's on it yet (nobody's said they're on
  // it, and nothing's been turned in), someone's on it, or something's been turned in (a pull
  // request, or for an idea, what someone built), which is waiting to be looked at.
  const SHOW = [['all', 'Everything open'], ['free', 'Nobody on it yet'], ['on-it', 'In progress'], ['turned-in', 'Turned in']];
  const SHOW_HINT = {
    free: 'Nobody’s said they’re on it, and nothing’s been turned in.',
    'on-it': 'Someone’s said they’re on it, and nothing’s been turned in yet.',
    'turned-in': 'There’s a pull request for it, or for an idea, something someone built.'
  };
  // Narrowed to where they were asked, if you chose to (or on a group's page, to that group):
  // everywhere, the public board, or one of your groups' members-only boards.
  const whereNow = () => S.view === 'group' ? S.group?.did || 'none' : S.where;
  const atWhere = (k, it) => k === 'all' || (k === 'public' ? !it.space : it.group?.did === k);
  const narrowWhere = items => whereNow() === 'all' ? items : items.filter(it => atWhere(whereNow(), it));
  // The groups on the board: the choices besides everywhere and public. (None, and there's no choice to make.)
  const boardGroups = () => { const m = new Map(); for (const it of S.board?.items || []) if (it.group?.did && !m.has(it.group.did)) m.set(it.group.did, it.group); return [...m.values()]; };
  const whereChoices = () => [['all', 'Everywhere'], ['public', 'Public'], ...boardGroups().map(g => [g.did, g.name])];
  const whereRow = items => `<div class="rs-from" role="group" aria-label="Where" data-rs-glide="where">${whereChoices().map(([k, l]) => {
    const n = items.filter(it => atWhere(k, it)).length;
    return `<button type="button" data-rs-where="${esc(k)}" aria-pressed="${S.where === k}"${k !== 'all' && k !== 'public' ? ` title="${esc(`Only what ${l}’s members asked for, on its members-only board`)}"` : k === 'public' ? ' title="Only what’s on the public board"' : ''}${n === 0 && S.where !== k ? ' class="rs-from-none"' : ''}>${k !== 'all' && k !== 'public' ? ico('lock') : ''}${esc(l)}<span class="rs-from-n">${n}</span></button>`;
  }).join('')}</div>`;
  const standsAs = it => { const k = progressOf(it, viewer()).key; return k === 'open' ? 'free' : k; };
  const shows = (k, it) => k === 'all' || standsAs(it) === k;
  const narrowShow = items => items.filter(it => shows(S.show, it));
  const showRow = items => `<div class="rs-from" role="group" aria-label="Which ones" data-rs-glide="show">${SHOW.map(([k, l]) => {
    const n = items.filter(it => shows(k, it)).length;
    return `<button type="button" data-rs-show="${k}" aria-pressed="${S.show === k}"${SHOW_HINT[k] ? ` title="${esc(SHOW_HINT[k])}"` : ''}${n === 0 && S.show !== k ? ' class="rs-from-none"' : ''}>${esc(l)}<span class="rs-from-n" data-rs-count="show-${k}">${n}</span></button>`;
  }).join('')}</div>`;
  const showEmpty = () => `<p class="rs-empty" data-rs-flip="empty">${esc({ free: 'Someone’s on each of these already.', 'on-it': 'Nobody’s in the middle of any of these right now.', 'turned-in': 'Nothing’s been turned in for any of these yet.' }[S.show] || '')} <button class="rs-link" type="button" data-rs-show="all">Show everything open</button></p>`;
  // Once nothing someone else asked for is free (each has someone on it or something turned in,
  // or there's nothing at all), the top of the list offers to tell people on Bluesky that you've
  // got rain to spare. (It doesn't name your plan or offer "usage": what you're offering is your
  // agent's work, not your plan.) Under it, a dashed rule, and under that what's already being
  // helped with.
  const allTaken = all => !!S.board && !S.error && !all.some(it => it.repo !== viewer() && standsAs(it) === 'free');
  // (Bluesky's butterfly, filled, as the footer on rainshare.dev draws it.)
  const BSKY = '<svg class="rs-i rs-bsky-i" viewBox="0 0 600 530" aria-hidden="true"><path d="m135.72 44.03c66.496 49.921 138.02 151.14 164.28 205.46 26.262-54.316 97.782-155.54 164.28-205.46 47.98-36.021 125.72-63.892 125.72 24.795 0 17.712-10.155 148.79-16.111 170.07-20.703 73.984-96.144 92.854-163.25 81.433 117.3 19.964 147.14 86.092 82.697 152.22-122.39 125.59-175.91-31.511-189.63-71.766-2.514-7.3797-3.6904-10.832-3.7077-7.8964-0.0174-2.9357-1.1937 0.51669-3.7077 7.8964-13.714 40.255-67.233 197.36-189.63 71.766-64.444-66.128-34.605-132.26 82.697-152.22-67.108 11.421-142.55-7.4491-163.25-81.433-5.9562-21.282-16.111-152.36-16.111-170.07 0-88.687 77.742-60.816 125.72-24.795z"/></svg>';
  const spareUrl = () => `https://bsky.app/intent/compose?text=${encodeURIComponent(`I’ve got rain to spare. Post an idea or a project you’d like help with on @${HANDLE} and I’ll direct my agent. ${SITE}`)}`;
  const spareCard = inList => {
    const body = `<a class="rs-item rs-spare" href="${esc(spareUrl())}" target="_blank" rel="noopener">
        <span class="rs-item-main">
          <span class="rs-item-title">Got rain to spare?</span>
          <span class="rs-item-ask">Let people know on Bluesky, and they can post something here for your agent.</span>
          <span class="rs-item-line"><span class="rs-spare-go">${BSKY}Post on Bluesky${ico('out')}</span></span>
        </span>
        <span class="rs-spare-pic" aria-hidden="true">${ico('drop')}</span>
      </a>`;
    const rule = '<div class="rs-spare-rule" role="separator"><span>Someone’s already on each of these</span></div>';
    return inList ? `<li class="rs-spare-li">${body}${rule}</li>` : `<div class="rs-spare-alone">${body}</div>`;
  };
  // Over the list: a button that says how it's sorted and folds out the other ways, and one that
  // folds out what narrows it (who asked, and whether anyone's on it). Whatever is narrowing it
  // shows beside that button while it's folded away, each a press from undone. (One folds away
  // when the other folds out.)
  function tools(all, byFrom, everywhere = all){
    const fromLabel = (FROM.find(([k]) => k === S.from) || [])[1], showLabel = (SHOW.find(([k]) => k === S.show) || SHOW[0])[1];
    // (On a group's page it's that group's board already, so there's no "Where" to choose.)
    const wheres = S.view !== 'group' && boardGroups().length, whereLabel = (whereChoices().find(([k]) => k === S.where) || [])[1];
    const on = [
      wheres && S.where !== 'all' && whereLabel ? `<button type="button" data-rs-where="all" aria-label="${esc(`Stop showing only ${S.where === 'public' ? 'the public board' : whereLabel}`)}">${esc(whereLabel)}${ico('close')}</button>` : '',
      signedIn() && S.from !== 'anyone' && fromLabel ? `<button type="button" data-rs-from="anyone" aria-label="${esc(`Stop showing only ${fromLabel.toLowerCase()}`)}">${esc(fromLabel)}${ico('close')}</button>` : '',
      S.show !== 'all' ? `<button type="button" data-rs-show="all" aria-label="${esc(`Stop showing only ${showLabel.toLowerCase()}`)}">${esc(showLabel)}${ico('close')}</button>` : ''
    ].filter(Boolean);
    const open = !!S.open.filters, sorting = !!S.open.sort, cur = sortChoices().find(o => o[0] === sortNow());
    return `<div class="rs-tools">
        <button type="button" class="rs-filter-btn rs-sort-btn" data-rs-act="sorts" aria-expanded="${sorting}" aria-controls="rsSorts" aria-label="${esc(`Sort: ${cur[1]}`)}">${ico('sort')}${esc(cur[1])}</button>
        <div class="rs-filter-bar">
          ${on.length && !open ? `<div class="rs-from rs-filter-on" data-rs-flip="filter-on">${on.join('')}</div>` : ''}
          <button type="button" class="rs-filter-btn" data-rs-act="filters" aria-expanded="${open}" aria-controls="rsFilters">${ico('filter')}Filter${on.length ? `<span class="rs-from-n" data-rs-count="filters-on">${on.length}</span>` : ''}</button>
        </div>
      </div>
      ${sorting ? `<div class="rs-filters" id="rsSorts" data-rs-flip="sorts" data-rs-flip-in="open">
        <div class="rs-filter-row"><span class="rs-from-l">Sort by</span><div class="rs-from" role="group" aria-label="Sort by">${sortChoices().map(([k, l, hint]) => `<button type="button" data-rs-sort="${k}" aria-pressed="${k === cur[0]}" title="${esc(hint)}">${esc(l)}</button>`).join('')}</div></div>
        <p class="rs-sort-why">${esc(cur[2])}</p>
      </div>` : ''}
      ${open ? `<div class="rs-filters" id="rsFilters" data-rs-flip="filters" data-rs-flip-in="open">
        ${wheres ? `<div class="rs-filter-row"><span class="rs-from-l">Where</span>${whereRow(everywhere)}</div>` : ''}
        ${signedIn() ? `<div class="rs-filter-row"><span class="rs-from-l">Who asked</span>${fromRow(all)}</div>` : ''}
        <div class="rs-filter-row"><span class="rs-from-l">Show</span>${showRow(byFrom)}</div>
      </div>` : ''}`;
  }
  // Pull requests on an ask's forge that mention it and weren't turned in here (linkedPulls, in
  // ../core/subjects.js), with the ones that are yours marked: by your GitHub username, from your
  // settings, or on knotless by your handle. Asked once in ten minutes for each ask, since GitHub
  // lets a browser that isn't signed in ask 60 things an hour. The example board's are made up,
  // so it has none.
  const pullsSaid = new Map();   // seed URI -> { list, at }
  async function pullsFor(it){
    if (!it || it.example || S.source?.demo) return [];
    const was = pullsSaid.get(it.uri);
    let list = was && Date.now() - was.at < 10 * 60e3 ? was.list : null;
    if (!list) {
      list = (Array.isArray(it.linked) ? it.linked : await linkedPulls(it.value?.subject, { rkey: parseUri(it.uri)?.rkey }).catch(() => null)) || [];
      pullsSaid.set(it.uri, { list, at: Date.now() });
    }
    const turned = new Set((it.deliveries || []).map(x => pullKey(x.value?.url || x.value?.pull)).filter(Boolean));
    const gh = myGithub()?.toLowerCase(), handle = String(self()?.handle || '').toLowerCase();
    return list.filter(p => !turned.has(pullKey(p.url))).map(p => ({ ...p, yours: !!p.by && [gh, handle].includes(String(p.by).toLowerCase()) }));
  }
  // An ask you're on whose pull request is up, but not turned in: the board says so, with the
  // button that turns it in (the dialog has it filled in). Only on GitHub, with your username in
  // your settings, for up to three of the asks you're on; "Not now" puts it away for this visit.
  const UP_LATER = 'rs:up-later';
  const upLater = () => { try { return new Set(JSON.parse(sessionStorage.getItem(UP_LATER) || '[]')); } catch (_) { return new Set(); } };
  const upFound = new Map();     // seed URI -> your pull request there, once asked
  const upAsked = new Set();
  function upNote(){
    if (!signedIn() || !S.board || !myGithub() || S.source?.demo) return '';
    const later = upLater();
    const mineOn = S.board.items.filter(it => isOpen(it) && !it.hidden && it.repo !== viewer() && myTake(it) && webRepoOf(it)
      && !(it.deliveries || []).some(x => x.repo === viewer()) && !later.has(it.uri)).slice(0, 3);
    const ask = mineOn.filter(it => !upAsked.has(it.uri));
    if (ask.length) {
      ask.forEach(it => upAsked.add(it.uri));
      Promise.all(ask.map(it => pullsFor(it).then(l => { const p = l.find(x => x.yours && x.state !== 'closed'); if (p) upFound.set(it.uri, p); }, () => {})))
        .then(() => { if (ask.some(it => upFound.has(it.uri)) && S.view === 'board') rerender(); });
    }
    const it = mineOn.find(x => upFound.has(x.uri));
    if (!it) return '';
    const p = upFound.get(it.uri);
    return `<div class="rs-note rs-on rs-up-note" data-rs-up>${lifeIco('up')}<span><b>Your pull request for “${esc(it.value.title)}” is ${p.state === 'merged' ? 'merged' : 'up'} on GitHub.</b> Turn it in, so ${esc(firstName(it.author))} knows it’s ready${p.state === 'merged' ? ' to accept' : ' to look at'}.</span>
      <div class="rs-row"><button class="rs-btn rs-primary rs-sm" type="button" data-rs-turnin="${esc(it.uri)}">Turn it in</button><button class="rs-link" type="button" data-rs-act="up-later" data-rs-uri="${esc(it.uri)}">Not now</button></div></div>`;
  }
  // Your asks with work turned in that you haven't accepted: accepting it is what grows the
  // helper's plant, so the board says so until it's done, or until you say not now (for this
  // visit, unless something new comes in). Your asks with nothing turned in that look finished
  // anyway (a pull request that mentions one was merged, or its issue was closed) are here too,
  // since only you can mark them done. What the forge says is asked with the rest of the board's
  // (lookBoard), and the note fills in when it answers.
  const LATER = 'rs:waiting-later';
  const laterOn = () => { try { return new Set(JSON.parse(sessionStorage.getItem(LATER) || '[]')); } catch (_) { return new Set(); } };
  const waitingOn = () => !signedIn() || !S.board ? [] : S.board.items.filter(it => it.repo === viewer() && isOpen(it) && !it.hidden && ((it.deliveries || []).length || stand(it).settled));
  function waitingNote(){
    const all = waitingOn(), later = laterOn();
    if (!all.length || all.every(it => later.has(it.uri))) return '';
    // (An idea's turn-ins aren't asked about with the board's, which looks at asks with somewhere to look.)
    for (const it of all) if (!lookable(it)) lookPulls(it);
    const merged = it => (it.deliveries || []).some(d => d.state === 'merged');
    const helpers = it => [...new Map((it.deliveries || []).map(d => [d.repo, d.author])).values()];
    const alone = it => !(it.deliveries || []).length, forge = it => FORGE_NAMES[describeSubject(it.value?.subject)?.forge] || 'the forge';
    let body;
    if (all.length === 1 && alone(all[0])) {
      const it = all[0];
      body = `<span><b>“${esc(it.value.title)}” may be done.</b> ${esc(stand(it).planter?.text || '')}</span>
        <div class="rs-row">${a(pathOf(it), 'Look it over', 'rs-link')}<button class="rs-link" type="button" data-rs-act="waiting-later">Not now</button></div>`;
    } else if (all.length === 1) {
      const it = all[0], hs = helpers(it), n = (it.deliveries || []).length, idea = !describeSubject(it.value?.subject);
      const who = hs.length > 1 ? `${hs.length} people` : firstName(hs[0]), what = idea ? 'something they built' : n > 1 ? 'pull requests' : 'a pull request';
      body = `<span><b>${esc(who)} turned in ${what} for “${esc(it.value.title)}”${merged(it) ? ', and it’s been merged' : ''}.</b> If it does the job, accept it, and it grows in ${hs.length > 1 ? 'their gardens' : 'their garden'}.</span>
        <div class="rs-row">${a(pathOf(it), 'Look it over', 'rs-link')}<button class="rs-link" type="button" data-rs-act="waiting-later">Not now</button></div>`;
    } else {
      const lead = all.some(alone) ? `<b>${all.length} of your asks need a look.</b> Accept what does the job, so it grows in your helpers’ gardens, and mark done what’s finished.`
        : `<b>Work is waiting for you on ${all.length} of your asks.</b> Accepting what does the job is how it grows in your helpers’ gardens.`;
      const said = it => alone(it) ? (stand(it).verdict === 'merged' ? `Merged on ${forge(it)}` : `Issue closed on ${forge(it)}`) : join(helpers(it).map(firstName)) + (merged(it) ? ' · merged' : '');
      body = `<span>${lead}</span>
        <ul class="rs-waiting-list">${all.map(it => `<li>${a(pathOf(it), esc(it.value.title), 'rs-link')}<small>${esc(said(it))}</small></li>`).join('')}</ul>
        <div class="rs-row"><button class="rs-link" type="button" data-rs-act="waiting-later">Not now</button></div>`;
    }
    return `<div class="rs-note rs-on rs-waiting" data-rs-waiting>${lifeIco('up')}${body}</div>`;
  }
  // One card: who and when across the top, then beside its plant the title, the start of the ask
  // in their own words, a quiet line (how well it suits you, or that it's yours or done) and where
  // it stands. Where the work is and how big a job it is are in its details, and so is who it's
  // open to unless you know them.
  // In the board's Done section (`done`), when is when it was accepted, the word "Done" is left
  // to the heading, and what whoever asked said then is quoted under the rest.
  // (Probably done, in a few words: "Merged, waiting for Ewan", "Issue closed on GitHub".)
  const settledText = (it, st) => st.verdict === 'merged' ? `Merged, waiting for ${firstName(it.author)}` : `Issue closed on ${FORGE_NAMES[describeSubject(it.value?.subject)?.forge] || 'the forge'}`;
  function card(it, { nav = false, fresh = false, done = false } = {}){
    const sq = it.value || {}, p = it.author || {}, mine = it.repo === viewer(), on = !nav && it.uri === S.pick;
    const rel = mine ? '' : relationText(it, viewer(), { audience: false }), ask = askExcerpt(sq.spec, 180);
    const pr = progressOf(it, viewer()), short = progressShort(it, viewer());
    // (Open, but a pull request for it was merged or its issue closed: probably done, and said so.)
    const st = isOpen(it) && !it.hidden ? stand(it) : null;
    let line = '';
    if (it.hidden) line = `<span class="rs-state rs-hidden-state">${ico('shield')}Hidden by Rainshare</span>`;
    else if (!isOpen(it)) line = done ? '' : `<span class="rs-state${sq.state === 'sprouted' ? ' rs-ok' : ''}">${sq.state === 'sprouted' ? lifeIco('sprouted') : ''}${esc(stateText(sq))}</span>`;
    // (Yours, with something turned in: it's waiting on you to look, and that's said.)
    else if (mine) line = pr.key === 'turned-in' ? '<span class="rs-yours-wait">Yours: waiting for you</span>' : st?.settled ? '<span class="rs-yours-wait">Yours: may be done</span>' : '<span>Yours</span>';
    else if (shelved(it)) line = `<span class="rs-state rs-archived">${ico('archive')}${esc(`Nothing from ${firstName(p)} since ${quietSince(it)}`)}</span>`;
    else if (st?.settled) line = `<span class="rs-state rs-settled">${ico('check')}${esc(settledText(it, st))}</span>`;
    else if (FEATURES.fit && it.fit) line = `${drops(it.fit.level)}<span class="rs-fit-l">${esc(it.fit.label)}</span>`;
    const who = pr.helpers.filter(h => pr.key === 'done' ? h.didIt : pr.key === 'turned-in' ? h.turnedIn : true).slice(0, 3);
    // (What's been turned in, a pull request or what someone built, is a chip of its own, so it stands out down the list.)
    const faces = who.length ? `<span class="rs-faces" aria-hidden="true">${who.map(h => face(h.author, 'sm')).join('')}</span>` : '';
    const thanks = done && typeof sq.thanks === 'string' ? sq.thanks.replace(/\s+/g, ' ').trim() : '';
    const taken = !short ? '' : pr.key === 'turned-in' ? `<span class="rs-item-taken rs-turned-in">${faces}<span class="rs-chip">${ico(pr.idea ? 'link' : 'pull')}${esc(short)}</span></span>`
      : `<span class="rs-item-taken rs-${pr.key}">${faces}${esc(short)}</span>`;
    return `<li><a class="rs-item${on ? ' on' : ''}" href="${esc(href(pathOf(it)))}" ${nav ? `data-rs-go="${esc(pathOf(it))}"` : `data-rs-pick="${esc(it.uri)}"`}${on ? ' aria-current="true"' : ''} data-rs-flip="${esc(it.uri)}">
      <span class="rs-item-top">${face(p, 'xs')}<span class="rs-item-who"><b>${esc(mine ? 'You' : nameOf(p))}</b>${mine ? '' : hat(it.repo)}${rel ? `<span> · ${it.space ? ico('lock') : ''}${esc(rel)}</span>` : ''}</span>${fresh ? '<span class="rs-new" title="Posted since you last looked">New</span>' : ''}<time${done ? ' title="When it was accepted"' : ''}>${esc(ago(done ? grewAt(it) : sq.createdAt))}</time></span>
      <span class="rs-item-main">
        <span class="rs-item-title" data-rs-vt="title:${esc(it.uri)}">${esc(sq.title)}</span>
        ${ask ? `<span class="rs-item-ask">${esc(ask)}</span>` : ''}
        ${line || taken ? `<span class="rs-item-line">${line}${taken}</span>` : ''}
        ${thanks ? `<span class="rs-item-thanks">“${esc(thanks)}”</span>` : ''}
      </span>
      ${plantPic(pictureOf(sq), 52, { key: it.uri, vt: 'plant:' + it.uri })}
    </a></li>`;
  }
  // Where it stands, in a word that's coloured to match (open, in progress, turned in, done,
  // closed), and a row for each person on it or who turned something in: their face, name and
  // handle, what they did and when, each a press from their profile. A take only says someone
  // started, so the row says when, rather than claiming they're at it this minute.
  const PROGRESS_LIFE = { open: 'seed', 'on-it': 'rain', 'turned-in': 'up', done: 'sprouted', closed: 'seed' };
  // (`own` is the asker on the ask's own page, where the Accept buttons the note points at are.)
  function progressNote(it, key, { own, idea } = {}){
    const mine = it.repo === viewer(), who = firstName(it.author), merged = (it.deliveries || []).some(d => d.state === 'merged');
    // (Nobody here, but a pull request that mentions it was merged, or its issue was closed: "yet" would say it's waiting for someone.)
    if (key === 'open' && isOpen(it) && stand(it).settled) return 'Nobody took it on here, but it looks done.';
    if (key === 'open') return (it.takes || []).length ? 'Free again: nobody’s on it now.' : 'Nobody’s on it yet.';
    if (key === 'turned-in' && !mine) return merged ? `Merged. Waiting for ${who} to accept it.` : `Waiting for ${who} to look it over.`;
    if (key === 'turned-in' && own) return idea ? 'Look it over, and accept it if it’s what you had in mind.' : merged ? 'It’s been merged. If it did the job, accept it.' : 'Look it over, and accept it if it does the job.';
    if (key === 'closed') return mine ? 'You’re not looking for help with it now.' : `${who} isn’t looking for help with it now.`;
    return '';
  }
  // What someone turned in, under their row: the pull request (or, for an idea, where what they
  // built lives), opened on its own page, with what the forge says about it once it's been asked.
  const PULL_STATE = { open: ['Open', ''], merged: ['Merged', ' rs-ok'], closed: ['Closed', ' rs-dim'] };
  function pullLink(pl, { idea, forge, example, mine }){
    const label = idea ? (mine ? 'What you built' : 'What they built') : `Pull request${pl.number ? ' #' + pl.number : ''}${forge ? ' on ' + forge : ''}`;
    const st = PULL_STATE[pl.state], inner = `${ico(idea ? 'link' : 'pull')}<span class="rs-helper-pull-l">${esc(label)}</span>${st ? `<span class="rs-status${st[1]}">${st[0]}</span>` : ''}`;
    // (The example's pull requests are made up, so they aren't links.)
    return pl.link && !example ? `<a class="rs-helper-pull" href="${esc(pl.link)}" target="_blank" rel="noopener nofollow">${inner}${ico('out', 'rs-helper-out')}</a>` : `<span class="rs-helper-pull">${inner}</span>`;
  }
  // On the ask's own page (`full`), what the helper said with it and their agent's session come
  // under it. For the person who asked, while it's open, so does Accept, or the form it opens.
  function pullItem(pl, h, ctx){
    const more = ctx.full && (pl.note || (pl.session && !ctx.example))
      ? `<div class="rs-helper-more">${pl.note ? `<p>“${esc(pl.note)}”</p>` : ''}${pl.session && !ctx.example ? `<a class="rs-link" href="${esc(pl.session)}" target="_blank" rel="noopener nofollow">See the session${ico('out')}</a>` : ''}</div>` : '';
    const accept = !ctx.own || pl.didIt ? ''
      : S.accepting === pl.uri ? acceptForm(pl, h, ctx)
        : `<div class="rs-helper-act"><button class="rs-btn ${ctx.lead === pl.uri ? 'rs-primary' : 'rs-quiet'} rs-sm" type="button" data-rs-accept="${esc(pl.uri)}">${ico('check')}Accept</button></div>`;
    return pullLink(pl, { ...ctx, mine: h.mine }) + more + accept;
  }
  function helperRow(h, ctx){
    const p = h.author || {}, handle = !h.mine && p.displayName && p.handle ? '@' + p.handle : '';
    // A take whose day has passed with nothing turned in is someone who went quiet (../core/takes.js).
    const took = h.lapsed ? `Went quiet${h.due ? `: said by ${dayOf(h.due)}` : ''}` : h.took ? `Took it on ${ago(h.took)}${h.due ? `, until ${dayOf(h.due)}` : ''}` : 'On it';
    const what = [ctx.tie?.(h.did), h.didIt ? 'Did it' : h.turnedIn ? `Turned it in ${ago(h.turnedIn)}` : took, setupText(h.setup)].filter(Boolean).join(' · ');
    return `<li class="rs-helper${h.mine ? ' rs-me' : ''}">${a('profile/' + h.did, `${face(p)}<span class="rs-helper-text"><span class="rs-helper-name"><b>${esc(h.mine ? 'You' : nameOf(p))}</b>${hat(h.did)}${handle ? `<span class="rs-helper-handle">${esc(handle)}</span>` : ''}</span><small${h.didIt ? ' class="rs-ok"' : ''}>${esc(what)}</small>${h.note ? `<small class="rs-helper-note">“${esc(h.note)}”</small>` : ''}</span>${ico('next', 'rs-helper-go')}`, 'rs-helper-who')}${
      h.pulls.map(pl => pullItem(pl, h, ctx)).join('')}</li>`;
  }
  // Accepting what someone turned in marks the ask done with it, which puts it in their garden.
  // Vouching for them on Tangled can go along in the same press. The box starts unticked, and
  // after that is left as it was last time, in this browser.
  const ACCEPT_VOUCH = 'rs:accept-vouch';
  const vouchWanted = () => { try { return localStorage.getItem(ACCEPT_VOUCH) === '1'; } catch (_) { return false; } };
  const canVouch = did => !!S.source?.vouchFor && did !== viewer() && S.circle !== 'loading' && !word(did)?.mine;
  function acceptForm(pl, h, { idea }){
    const sq = S.seed?.value || {}, first = firstName(h.author);
    const vouch = !h.mine && canVouch(h.did) && connected('tangled'), on = vouch && vouchWanted();
    const what = idea ? (h.mine ? 'what you built' : `what ${first} built`) : h.mine ? 'your pull request' : `${first}’s pull request`;
    return `<form class="rs-form rs-accept" data-rs-form="accept">
      <input type="hidden" name="uri" value="${esc(pl.uri)}">
      <p><b>Accept ${esc(what)}?</b> Your ${esc(nounOf(sq))} is marked done, and it grows in ${h.mine ? 'your' : esc(first) + '’s'} garden.</p>
      ${h.mine ? '' : `<label>Say thanks <small>(optional, public, shown in ${esc(first)}’s garden)</small><input name="thanks" maxlength="300" autocomplete="off" placeholder="Thank you, this was just what I needed." value="${esc(S.drafts.thanks || '')}"></label>`}
      ${vouch ? `<label class="rs-check"><input type="checkbox" name="vouch"${on ? ' checked' : ''}> Vouch for ${esc(first)} on Tangled too</label>
        <label class="rs-accept-why"${on ? '' : ' hidden'}>Why you vouch for them <small>(optional, public)</small><input name="reason" maxlength="256" value="${esc(`Helped with “${sq.title}” through Rainshare.`)}"></label>` : ''}
      <div class="rs-row"><button class="rs-btn rs-primary rs-sm" type="submit">${ico('check')}Accept</button><button class="rs-link" type="button" data-rs-act="accept-cancel">Cancel</button></div>
    </form>`;
  }
  // Once it's done, the person who asked can thank whoever did it, vouch for them if they
  // haven't, and close the issue on the forge if it's still open there.
  function followUps(it, pr, st){
    const sq = it.value || {}, forge = FORGE_NAMES[describeSubject(sq.subject)?.forge] || 'the forge', items = [];
    const others = pr.helpers.filter(x => x.didIt && !x.mine);
    // Thanks kept with the ask, shown beside the plant in their garden: said when accepting, or here after.
    const writing = S.open.thanks === it.uri;
    if (others.length && !writing && !sq.thanks) items.push(`<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-act="thanks-open">Say thanks</button>`);
    for (const h of others) {
      const first = firstName(h.author), thank = thankUrl(it, h);
      if (thank) items.push(`<a class="rs-btn rs-quiet rs-sm" href="${esc(thank)}" target="_blank" rel="noopener">Thank ${esc(first)} on Bluesky${ico('out')}</a>`);
      if (canVouch(h.did) && S.vouching?.did !== h.did) items.push(`<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-vouch="${esc(h.did)}" data-rs-evidence="${esc(h.pulls.find(x => x.didIt)?.uri || '')}">${ico('hat')}Vouch for ${esc(first)}</button>`);
    }
    if (st.planter?.do === 'close-issue' && safeHttp(st.planter.href) && !it.example) items.push(`<a class="rs-btn rs-quiet rs-sm" href="${esc(safeHttp(st.planter.href))}" target="_blank" rel="noopener">Close the issue on ${esc(forge)}${ico('out')}</a>`);
    const vouching = S.vouching && pr.helpers.find(h => h.did === S.vouching.did && h.didIt);
    const form = vouching ? vouchForm(vouching.did, vouching.author, { evidence: S.vouching.evidence, reason: `Helped with “${sq.title}” through Rainshare.` }) : '';
    const names = join(others.map(h => firstName(h.author) + '’s'));
    const thanksForm = writing && others.length ? `<form class="rs-form rs-thanksform" data-rs-form="thanks">
        <label>Your thanks <small>(public, shown in ${esc(names)} garden)</small><input name="thanks" maxlength="300" autocomplete="off" value="${esc(S.drafts.thanks ?? sq.thanks ?? '')}" placeholder="Thank you, this was just what I needed."></label>
        <div class="rs-row"><button class="rs-btn rs-primary rs-sm" type="submit">Save</button><button class="rs-link" type="button" data-rs-act="thanks-cancel">Cancel</button></div>
      </form>` : '';
    return items.length || form || thanksForm ? `<div class="rs-follow">${items.length ? `<div class="rs-row">${items.join('')}</div>` : ''}${thanksForm}${form}</div>` : '';
  }
  // What whoever asked said when they accepted it, on the ask: under who did it. They can
  // change it from here (while it's being changed, the form says it instead).
  const thanksQuote = (it, { own } = {}) => {
    const t = it.value?.state === 'sprouted' && typeof it.value.thanks === 'string' ? it.value.thanks.trim() : '';
    if (!t || S.open.thanks === it.uri) return '';
    const change = own ? ` <button class="rs-link" type="button" data-rs-act="thanks-open">Change</button>` : '';
    return `<p class="rs-thanks"><b>${it.repo === viewer() ? 'You' : esc(firstName(it.author))}</b> said: “${esc(t)}”${change}</p>`;
  };
  // Where it stands and who's helping. On the ask's own page (`full`), it's also where whoever
  // asked does what comes next (`own`, from standing): share it while nobody's on it, accept what
  // comes in, and follow up once it's done.
  function progressBlock(it, { full = false, own = null } = {}){
    const pr = progressOf(it, viewer()), open = isOpen(it), mineOpen = !!own && open;
    const note = progressNote(it, pr.key, { own: mineOpen, idea: pr.idea });
    const lead = mineOpen ? (own.planter?.do === 'sprout' ? own.planter.delivery : pr.pulls.find(x => !x.didIt)?.uri) : null;
    // (On its own page, each helper's row also says how you know them.)
    const tie = full ? did => tieWord([...(it.deliveries || []), ...(it.takes || [])].find(r => r.repo === did && r.ties)) : null;
    const ctx = { idea: pr.idea, forge: FORGE_NAMES[describeSubject(it.value?.subject)?.forge] || '', example: !!it.example, full, own: mineOpen, lead, tie };
    // Nothing turned in, but the issue was closed, or a pull request nobody turned in was merged:
    // it may be done anyway, with nobody to accept it from.
    const pl = mineOpen ? own.planter : null, alone = pl && (pl.do === 'look' || pl.do === 'close');
    const next = alone ? `<p class="rs-note">${lifeIco('up')}<span>${esc(pl.text)}</span>${pr.pulls.length ? '' : '<button class="rs-btn rs-primary rs-sm" type="button" data-rs-act="sprout">Mark it done</button>'}</p>` : '';
    const share = mineOpen && pr.key === 'open' ? `<div class="rs-row">${shareBtn(it, 'Share on Bluesky')}</div>` : '';
    const m = moment(it);
    return `<div class="rs-progress${own ? ' rs-progress-own' : ''}${m ? ' rs-moment' : ''}" data-rs-progress="${esc(it.uri)}"${m ? ` style="--rs-since:${m.since}ms"` : ''}>
      <p class="rs-progress-head"><span class="rs-pill rs-pill-${pr.key}">${lifeIco(PROGRESS_LIFE[pr.key])}${esc(pr.label)}</span>${note ? `<span class="rs-muted">${esc(note)}</span>` : ''}</p>
      ${share}${next}
      ${pr.helpers.length ? `<ul class="rs-helpers" aria-label="Who’s helping">${pr.helpers.map(h => helperRow(h, ctx)).join('')}</ul>` : ''}
      ${thanksQuote(it, { own: !!own && pr.helpers.some(h => h.didIt && !h.mine) })}
      ${own && it.value?.state === 'sprouted' ? followUps(it, pr, own) : ''}
    </div>`;
  }
  /* ---------- what the forge says about the asks on the board ---------- */
  // Whether each open ask's issue is still open, and whether a pull request for it was merged
  // (look, in ../core/status.js), so the board can tell an ask that's probably done already
  // from one that needs an agent, before anyone directs theirs at it. Once the board's drawn,
  // its open asks are looked at two at a time, from the top (the one you pick goes first), and
  // what the forge said is kept in this browser for half an hour: GitHub lets a browser that
  // isn't signed in ask 60 things an hour, and a board read again a minute later is new copies
  // of the same asks. (The example board's pull requests are made up, so it has none.)
  const FORGE_KEY = 'rs:forge-said', FORGE_KEEP = 30 * 60e3, FORGE_AT_ONCE = 2;
  let forgeSaid = null;
  function forgeNotes(){
    if (forgeSaid) return forgeSaid;
    forgeSaid = new Map();
    try { for (const n of JSON.parse(localStorage.getItem(FORGE_KEY) || '[]')) if (n?.uri && Date.now() - n.lookedAt < FORGE_KEEP) forgeSaid.set(n.uri, n); } catch (_) {}
    return forgeSaid;
  }
  function keepNotes(it){
    const n = notesOf(it), all = forgeNotes();
    if (!n) return;
    all.delete(n.uri); all.set(n.uri, n);
    for (const [k, v] of all) if (!(Date.now() - v.lookedAt < FORGE_KEEP)) all.delete(k);
    try { localStorage.setItem(FORGE_KEY, JSON.stringify([...all.values()].slice(-200))); } catch (_) {}
  }
  // What the forge said a little while ago, onto a fresher copy of the same ask.
  function recall(it){ const n = it?.uri && forgeNotes().get(it.uri); return n ? carry(n, it, { maxAge: FORGE_KEEP }) : it; }
  const lookable = it => !!it && !it.example && !S.source?.demo && isOpen(it) && !it.hidden && !!describeSubject(it.value?.subject);
  const lookedLately = it => Date.now() - it.lookedAt < FORGE_KEEP;
  const lookingAt = new Set(), lookLine = [];   // the asks (by URI) being looked at, and the ones waiting their turn
  function lookAt(uri, { first = false } = {}){
    if (lookingAt.has(uri)) return;
    const i = lookLine.indexOf(uri);
    if (i >= 0 && !first) return;
    if (i >= 0) lookLine.splice(i, 1);
    if (first) lookLine.unshift(uri); else lookLine.push(uri);
    lookNext();
  }
  function lookNext(){
    while (lookingAt.size < FORGE_AT_ONCE && lookLine.length) {
      const uri = lookLine.shift(), it = S.board?.items.find(x => x.uri === uri);
      if (!lookable(it) || lookedLately(it)) continue;
      lookingAt.add(uri);
      look(it).catch(() => {}).then(() => {
        lookingAt.delete(uri); keepNotes(it);
        // (The board may have been read again meanwhile: its new copy of the ask hears it too.)
        const now = S.board?.items.find(x => x.uri === uri);
        if (now && now !== it) recall(now);
        heard(now || it);
        lookNext();
      });
    }
  }
  function lookBoard(){
    // (A board drawn out of sight, behind another page, waits until it's on screen.)
    if (!S.board || S.source?.demo || root.closest('[hidden]')) return;
    // (Not what's archived already: the forge has nothing to say that would bring it back, and
    // GitHub only answers so many questions an hour. Picked, one is looked at all the same.)
    for (const it of boardOrdered().items) if (lookable(it) && !shelved(it) && !lookedLately(recall(it))) lookAt(it.uri);
  }
  // Which asks are archived, and which probably done (open, but a pull request for each was merged
  // or its issue was closed), as the board was last drawn with them, and as they are now.
  let settledDrawn = '';
  const placed = items => items.map(it => shelved(it) ? 'archived:' + it.uri : stand(it).settled ? 'settled:' + it.uri : '').filter(Boolean).sort().join(' ');
  const settledNow = () => S.board ? placed(boardOrdered().items) : '';
  // Once the forge answers, it shows where the ask is: beside the list if it's the one picked, in
  // the note about your own asks, and, if it moved the ask in or out of what's probably done or
  // archived (a pull request that mentions it can archive it), in the board itself, drawn again a
  // moment later (once, for all that answered by then).
  let redrawing = 0;
  function heard(it){
    if (S.view !== 'board' || !it) return;
    if (S.pick === it.uri) refreshDetail(it);
    if (settledNow() !== settledDrawn) { redrawing ||= setTimeout(() => { redrawing = 0; if (S.view === 'board' && settledNow() !== settledDrawn) redrawBoard(); }, 300); return; }
    const w = root.querySelector('[data-rs-waiting]');
    if (w && it.repo === viewer()) w.outerHTML = waitingNote();
  }
  // The picked ask's panel, where the forge's answer changes it: where it stands, and what's said
  // over the buttons. The rest (and where it's scrolled to) is left as it was.
  function refreshDetail(it){
    const box = root.querySelector('.rs-side .rs-detail');
    if (!box) return;
    const t = document.createElement('div');
    t.innerHTML = detail(it);
    for (const sel of ['[data-rs-progress]', '[data-rs-acts]']) { const was = box.querySelector(sel), now = t.querySelector(sel); if (was && now) was.replaceWith(now); }
  }
  // The whole board again, where the panel beside it stays scrolled where it was.
  function redrawBoard(){
    const top = root.querySelector('.rs-side')?.scrollTop || 0;
    rerender();
    const side = root.querySelector('.rs-side');
    if (side && top) side.scrollTop = top;
  }
  // For an ask that isn't looked at with the rest (one that's done, or an idea with no repo yet),
  // only what's been turned in is asked after, once each, when it's picked or waiting on you.
  const asking = new WeakSet();
  function lookPulls(it){
    if (!it || it.example || S.source?.demo) return;
    const todo = (it.deliveries || []).filter(d => d.state === undefined && !asking.has(d));
    if (!todo.length) return;
    todo.forEach(d => asking.add(d));
    Promise.all(todo.map(d => pullState({ url: d.value?.url, pull: d.value?.pull, subject: it.value?.subject }).then(st => { d.state = st; }))).then(() => {
      // (Kept with the rest, so a board read again doesn't ask again. Its issue and the pull
      // requests that mention it aren't noted, so they're still asked after where they're wanted.)
      it.lookedAt ||= Date.now(); keepNotes(it);
      heard(it);
    });
  }
  // Where, the job and what they'd like, each as a plain line. (Who's on it is over them: progressBlock.)
  function facts(it, extra = []){
    const sq = it.value || {}, d = describeSubject(sq.subject), mine = it.repo === viewer();
    const open = d?.href && !it.example ? ` · <a href="${esc(d.href)}" target="_blank" rel="noopener">open it</a>` : '';
    const rows = [
      ['Where', esc(whereText(sq)) + open],
      ['The job', esc(jobAndNotes(sq))],
      ['Models', esc(modelsText(sq, mine ? null : S.mine?.merged))],
      ...extra
    ];
    return `<dl class="rs-facts">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  }
  // The way from the panel (or the sheet) to the comments, which are only on the ask's own page:
  // it opens there, scrolled to them. (How many there are is only known once the page has been read.)
  function toTalk(it, page){
    const n = it.comments ? threads(it.comments, it.uri).reduce((k, t) => k + 1 + t.replies.length, 0) : null;
    return `<a href="${esc(href(page))}#comments" data-rs-go="${esc(page)}" data-rs-to="comments" class="rs-link">Comments${n ? ` <span class="rs-count">${n}</span>` : ''}</a>`;
  }
  function detail(it){
    const sq = it.value || {}, p = it.author || {}, mine = it.repo === viewer(), open = isOpen(it), page = pathOf(it);
    // (Picked, it's looked at before the rest of the board, so what's said over the buttons is right.)
    if (lookable(it) && !lookedLately(it)) lookAt(it.uri, { first: true }); else lookPulls(it);
    const rel = mine ? 'yours' : relationText(it, viewer());
    const f = FEATURES.fit && !mine && open && signedIn() ? it.fit || fit(it, me()) : null;
    let buttons;
    if (!open) buttons = a(page, sq.state === 'sprouted' ? 'See how it went' : 'Open it', 'rs-btn rs-quiet');
    else if (mine) buttons = a(page, 'Open it', 'rs-btn rs-primary') + shareBtn(it);
    else if (!signedIn()) buttons = (host.signIn ? '<button class="rs-btn rs-primary" type="button" data-rs-act="signin">Sign in to take it on</button>' : '') + mdBtn(it) + shareBtn(it);
    // (On it: turning it in is a short dialog too. Once it's turned in, what's next is on its page.)
    else if (myTake(it)) buttons = (it.deliveries || []).some(x => x.repo === viewer()) ? a(page, 'See where it stands', 'rs-btn rs-quiet')
      : `<button class="rs-btn rs-primary" type="button" data-rs-turnin="${esc(it.uri)}">${ico(describeSubject(sq.subject) ? 'pull' : 'link')}Turn it in</button>`;
    // (Probably done already, or archived: the way to go ahead is still there, but it isn't the one that stands out.)
    else buttons = stand(it).settled || shelved(it) ? `<button class="rs-btn rs-quiet" type="button" data-rs-take="${esc(it.uri)}">${ico('drop')}Direct my agent anyway</button>${shareBtn(it)}`
      : `<button class="rs-btn rs-primary" type="button" data-rs-take="${esc(it.uri)}">${ico('drop')}Direct my agent</button>${shareBtn(it)}`;
    const hint = open && !mine && signedIn() && !myTake(it) ? sendHint(it) : '';
    const st = open && !mine && !myTake(it) ? stand(it) : null;
    // Yours, and something's come of it (work turned in, a pull request merged, the issue closed): what to do next, which is done on its page.
    const next = open && mine ? stand(it).planter : null;
    const nextNote = next?.text ? `<p class="rs-note rs-on">${lifeIco('up')}<span>${esc(next.text)}</span></p>` : '';
    // Archived: why, and for whoever asked, how it comes back.
    const shelfNote = !shelved(it) ? '' : `<p class="rs-note">${ico('archive')}<span>${esc(mine
      ? `It’s archived: there’s work for it, and you haven’t changed it or commented on it since ${quietSince(it)}, so it’s off the board’s open list. Change it or comment on it to bring it back, or mark it done if the work did the job.`
      : `It’s archived: there’s already work for it, and ${firstName(p)} hasn’t changed it or commented on it since ${quietSince(it)}. It comes back to the open list if they do.`)}</span></p>`;
    // Who asked: their name, and under it how you know them and when, beside the ways to its page and out.
    const by = `<span class="rs-detail-by"><span class="rs-detail-name"><b>${esc(mine ? 'You' : nameOf(p))}</b>${hat(it.repo)}</span><small>${rel ? (it.space ? ico('lock') : '') + esc(rel) + ' · ' : ''}<span>${esc(ago(sq.createdAt))}</span></small></span>`;
    return `<article class="rs-detail">
      <div class="rs-detail-top">${a('profile/' + it.repo, face(p) + by, 'rs-who rs-detail-who')}
        <span class="rs-detail-tools">${a(page, `${ico('expand')}<span>Full page</span>`, 'rs-detail-page')}<button class="rs-sheet-close" type="button" data-rs-close-sheet aria-label="Close">${ico('close')}</button></span></div>
      <div class="rs-seed-head"><div class="rs-seed-title"><h2 tabindex="-1" data-rs-vt="title:${esc(it.uri)}">${esc(sq.title)}</h2><p class="rs-muted"><span class="rs-stage-name">${esc(whatItIs(sq).name)}</span> · ${esc(whatItIs(sq).note)}</p></div>${plantPic(pictureOf(sq), 88, { key: it.uri, vt: 'plant:' + it.uri })}</div>
      ${progressBlock(it)}
      <div class="rs-ask"><span class="rs-label">The ask</span><p>${esc(askExcerpt(sq.spec) || 'No details beyond the title.')}</p><span class="rs-row">${a(page, 'Read all of it', 'rs-link')}${toTalk(it, page)}${askSizeText(sq.spec) ? `<small class="rs-muted">${esc(askSizeText(sq.spec))}</small>` : ''}</span></div>
      ${f ? fitBox(f)
        // Signed out, who it's for is said once: beside the name when it's everyone, here when it's narrower.
        : open && !signedIn() && !rel ? `<p class="rs-muted">${esc(audienceLine(sq, { authorName: firstName(p), groupName: it.group?.name }))}.</p>` : ''}
      ${facts(it, [
        !mine && planText(it.profile) ? ['Their AI plan', esc(planText(it.profile))] : null,
        signedIn() && !mine ? ['You and them', tiesList(it.repo, it.ties, p)] : null
      ].filter(Boolean))}
      ${open ? cautionNote(it) : ''}
      <div class="rs-slot" data-rs-acts="${esc(it.uri)}">${shelfNote}${heedNote(it, st)}${nextNote}<div class="rs-row rs-detail-actions">${buttons}</div>${hint}</div>
    </article>`;
  }
  // Over the list, one note at a time, the one that matters most: work waiting on you, then a pull
  // request of yours that's up and not turned in, then something of yours that grew, then setting
  // up your profile, then that it's early days. The
  // next shows once the one before is dealt with or put away.
  function boardNote(){
    const setup = () => signedIn() && S.mine && !S.mine.merged ? `<p class="rs-note">${ico('person')}<span>${FEATURES.priorities ? 'Say what you run and who you’d like to help, and your board is sorted to match.'
      : FEATURES.fit ? 'Say which AI plan you have and what you run. People see who they’d be helping, and your board is sorted by what suits you.'
        : 'Say which AI plan you have and what you run. People see who they’d be helping, and “Direct my agent” gets the command right.'}</span>${a('me', 'Set up your profile', 'rs-link')}</p>` : '';
    const early = () => signedIn() && !S.source?.demo && !stageSeen() ? `<p class="rs-note rs-stage-note">${ico('info')}<span>Rainshare is in early ${esc(STAGE)}, so things may change or break. What you post stays in your own account.</span><button class="rs-link" type="button" data-rs-act="stage-seen">Got it</button></p>` : '';
    for (const note of [waitingNote, upNote, grewNote, setup, early]) { const html = note(); if (html) return html; }
    return '';
  }
  // Under what's open, what's been done: asks whose asker accepted the work someone turned in, so
  // it grew in their garden (grown, in ../core/garden.js), newest first. It shows what's come of
  // Rainshare, a few at a time. Picked, one opens beside the list like the rest, with a way to see
  // how it went and none to direct an agent at it. (Narrowed to who asked, as the rest is, but not
  // to where it stands: it's all done.)
  const DONE_FEW = 6;
  const doneOnBoard = () => S.board ? narrowFrom(narrowWhere(grown(S.board.items.filter(it => !it.hidden)))) : [];
  // Between the two, asks that are open but probably finished: a pull request for each was
  // merged, or its issue was closed, and nobody's marked it done. Only whoever asked can, so here
  // they wait, out of the way of what still needs an agent. (Narrowed to who asked, as Done is.)
  function settledSection(all){
    if (!all.length) return '';
    const h = underLanding() && host.brand === 'rainshare' ? 'h3' : 'h2';
    return `<section class="rs-board-done rs-board-settled" aria-labelledby="rsSettledH">
        <div class="rs-board-done-head"><${h} id="rsSettledH">${lifeIco('up')}Probably done <span>${all.length}</span></${h}>
          <p>A pull request for each of these was merged, or its issue was closed. They’re waiting for whoever asked to mark them done, so there’s likely nothing left for an agent.</p></div>
        <ul class="rs-list" aria-label="Probably done">${all.map(it => card(it)).join('')}</ul>
      </section>`;
  }
  // Last, folded away: asks that are archived (../core/archive.js). Someone has done the work for
  // each, and whoever asked hasn't been near it for two weeks, so they clearly don't need an agent.
  // They're here rather than gone, and come back by themselves when whoever asked does anything.
  // (Narrowed to who asked, as the rest is.)
  function archivedSection(all){
    if (!all.length) return '';
    const h = underLanding() && host.brand === 'rainshare' ? 'h3' : 'h2';
    return `<section class="rs-board-done rs-board-archived" aria-labelledby="rsArchivedH">
        <div class="rs-board-done-head"><${h} id="rsArchivedH">${ico('archive')}Archived <span>${all.length}</span></${h}>
          <p>Someone turned in work for each of these, or opened a pull request that mentions it, and whoever asked hasn’t changed it or commented on it for over two weeks. Each comes back if they do.</p></div>
        ${S.open.archived ? `<ul class="rs-list" aria-label="Archived">${all.map(it => card(it)).join('')}</ul>` : ''}
        <button class="rs-link rs-board-done-more" type="button" data-rs-act="archived-more" aria-expanded="${!!S.open.archived}">${S.open.archived ? 'Hide ' : 'Show '}${all.length === 1 ? 'it' : 'them'}</button>
      </section>`;
  }
  function doneSection(all, shown){
    if (!all.length) return '';
    // (A level under the board's own heading, which is an h2 under the landing.)
    const h = underLanding() && host.brand === 'rainshare' ? 'h3' : 'h2', more = all.length - shown.length;
    return `<section class="rs-board-done" aria-labelledby="rsDoneH">
        <div class="rs-board-done-head"><${h} id="rsDoneH">${lifeIco('sprouted')}Done <span>${all.length}</span></${h}>
          <p>Someone turned in the work, and whoever asked accepted it. Each one grew in a helper’s garden.</p></div>
        <ul class="rs-list" aria-label="Done">${shown.map(it => card(it, { done: true })).join('')}</ul>
        ${all.length > DONE_FEW ? `<button class="rs-link rs-board-done-more" type="button" data-rs-act="done-more" aria-expanded="${!!S.open.done}">${S.open.done ? 'Show fewer' : `Show ${more} more`}</button>` : ''}
      </section>`;
  }
  function renderBoard({ head, empty: emptyText } = {}){
    lookBoard();
    const ord = S.board ? boardOrdered() : { items: [], fresh: 0 }, open = narrowWhere(ord.items);
    // (Everything open, before it's narrowed to where it was asked: for the "Where" choices' counts.)
    const everywhere = ord.items.filter(it => !shelved(it) && !stand(it).settled);
    // (What's archived, and what's probably done, have sections of their own, so they aren't
    // counted or shown with what's open.)
    const archivedAll = open.filter(shelved), shelf = narrowFrom(archivedAll);
    const settledAll = open.filter(it => !archivedAll.includes(it) && stand(it).settled), settled = narrowFrom(settledAll);
    const all = open.filter(it => !archivedAll.includes(it) && !settledAll.includes(it)), byFrom = narrowFrom(all), items = narrowShow(byFrom);
    settledDrawn = placed(open);
    const doneAll = doneOnBoard(), done = S.open.done ? doneAll : doneAll.slice(0, DONE_FEW);
    S.shown = [...items, ...settled, ...done, ...(S.open.archived ? shelf : [])];
    markBoardSeen(open);
    // What's new is at the top (unless it's sorted by what's waiting longest), over a dashed
    // rule, with what was here when you last looked under it.
    const fresh = new Set(ord.items.slice(0, ord.fresh).map(it => it.uri)), freshN = items.filter(it => fresh.has(it.uri)).length;
    const seenRule = '<li class="rs-seen-li"><div class="rs-spare-rule" role="separator"><span>Here when you last looked</span></div></li>';
    const cards = items.map((it, i) => (i === freshN && freshN ? seenRule : '') + card(it, { fresh: isNew(it) })).join('');
    if (S.shown.length && !S.shown.some(i => i.uri === S.pick)) { S.pick = S.shown[0].uri; S.sheet = false; }
    const sel = S.shown.find(i => i.uri === S.pick), spare = allTaken(all);
    const fc = forecastOf(S.mine?.merged);
    const empty = emptyText || (signedIn() ? `${doneAll.length ? 'Nothing’s open right now.' : 'Nothing here yet.'} When someone you follow asks for help, it shows up here.`
      : doneAll.length ? 'Nothing’s open to everyone right now. Sign in and ask for help.' : 'Nothing’s open to everyone yet. Sign in and ask for help to post the first one.');
    const openEmpty = () => (byFrom.length ? showEmpty() : all.length ? fromEmpty() : `<p class="rs-empty">${empty}</p>`) + (spare ? spareCard(false) : '');
    const signedOutLede = `Sign in to see the ones from people you follow too${FEATURES.fit ? ', sorted by how well each suits you' : ''}.`;
    // Beside "Ask for rain", the way to your own page: led by your garden once there's one,
    // else by what you've asked for.
    const asked = signedIn() && S.board ? S.board.items.filter(it => it.repo === viewer()).length : 0;
    const yours = !signedIn() || !S.garden ? ''
      : S.garden.length ? a('profile/' + viewer(), `${plantPic(S.garden[0].picture || S.garden[0].stage, 26, { key: S.garden[0].uri })}Helped with ${S.garden.length}`, 'rs-btn rs-quiet rs-watered-btn')
        : asked ? a('profile/' + viewer(), `${ico('person')}Your asks <span class="rs-from-n">${asked}</span>`, 'rs-btn rs-quiet') : '';
    return `
      ${head ?? `<header class="rs-head">
        <div class="rs-brand">${host.brand !== 'rainshare' ? `<span class="rs-logo">${ico('drop')}</span>` : ''}<div>${
          host.brand !== 'rainshare' ? `<h1>Rainshare</h1><p>${lit('Got rain to spare? Pick an idea or a project and direct your agent.')}</p>`
            // (Under the landing, which has the page's h1 and says what Rainshare is, it's one of its h2s.)
            : signedIn() ? (underLanding() ? `<h2>Ideas and projects you can help with</h2>` : `<h1>Ideas and projects you can help with</h1>`) + `<p>${lit('Got rain to spare? Pick one and direct your agent.')}</p>`
              : underLanding() ? `<h2>Ideas and projects anyone can help with</h2><p>${signedOutLede}</p>`
                // On its own, for someone who may have come straight here: the way to what Rainshare is.
                : `<h1>Ideas and projects anyone can help with</h1><p>${signedOutLede} ${host.landing ? a('', 'How Rainshare works', 'rs-link') : ''}</p>`
        }</div></div>
        <div class="rs-head-actions">
          ${yours}
          ${signedIn() && FEATURES.forecast ? a('me', `${skyIco(fc?.[0])}${fc ? esc(fc[1]) : 'Your forecast'}`, 'rs-btn rs-quiet rs-fc' + (fc ? ' rs-fc-' + fc[0] : '')) : ''}
          ${signedIn() ? a('new', `${ico('plus')}Ask for help`, 'rs-btn rs-primary')
            // (rainshare.dev's bar has its own "Sign in", and the landing its own form.)
            : host.signIn && host.brand !== 'rainshare' ? `<button class="rs-btn rs-primary" type="button" data-rs-act="signin">Sign in</button>` : ''}
        </div>
      </header>
      ${boardNote()}`}
      ${S.board && all.length ? tools(all, byFrom, everywhere) : ''}
      ${S.error ? `<p class="rs-note rs-bad">${plain(S.error)}</p>` : ''}
      ${!S.board ? boardSk({ fit: signedIn() && FEATURES.fit })
        : S.shown.length ? `<div class="rs-split${S.sheet ? ' rs-open' : ''}">
            <div class="rs-lists">
              ${items.length ? `<ul class="rs-list" aria-label="Ideas and projects">${spare ? spareCard(true) : ''}${cards}</ul>` : openEmpty()}
              ${settledSection(settled)}
              ${doneSection(doneAll, done)}
              ${archivedSection(shelf)}
            </div>
            <div class="rs-scrim" data-rs-close-sheet aria-hidden="true"></div>
            <aside class="rs-side" aria-label="The one you picked">${sel ? detail(sel) : ''}</aside>
          </div>`
        : openEmpty()}
      ${(S.board?.notes || []).map(n => `<p class="rs-note">${esc(n)}</p>`).join('')}
      ${
        // rainshare.dev has Agents in its own bar, and says where records live in its footer.
        host.brand === 'rainshare' ? '' : `<footer class="rs-foot">${a('agents', `${ico('term')}Direct agents from your terminal`, 'rs-link')}<span class="rs-muted">Every ask is a record in the account of whoever posted it.</span></footer>`}`;
  }
  /* ---------- one group's members-only board (group/<handle or DID>) ---------- */
  // Each group's Rainshare is a space of its own that only its members can read (../core/spaces.js).
  // Its page is the board narrowed to it, under the group's name, with "Ask for help" asking its
  // members only. Anyone else is told why it's closed to them, and what would open it.
  async function loadGroup(sub){
    const who = decode(sub.slice('group/'.length));
    if (S.group?.who !== who) S.group = { who, loading: true };
    render();
    const g = await S.source.group(who).catch(e => { console.warn('rainshare group', e); return null; });
    if (S.sub !== sub) return;
    S.group = g ? { who, ...g } : { who, missing: true };
    render();
    if (g?.mine?.space) loadBoard();
  }
  function renderGroup(){
    const G = S.group;
    if (!G || G.loading) { title('A group’s board'); return back() + headSk() + boardSk(); }
    if (G.missing) { title('Nothing here'); return nothingHere('There’s no group at this address. The link may have been cut short.'); }
    title(`${G.name} on Rainshare`);
    const handle = G.handle || G.did, mine = G.mine, board = mine?.space ? S.source.boardOf(G.did) : null;
    const askHere = signedIn() && mine?.space && board?.status !== 'closed' && board?.status !== 'missing';
    const head = `<header class="rs-head">
        <div class="rs-brand"><span class="rs-logo">${ico('lock')}</span><div>
          <h1>${esc(G.name)}</h1>
          <p>${lit(`Ideas and projects ${G.name}’s members would like help with. Only its members${G.memberCount ? `, ${G.memberCount === 1 ? '1 person' : `${Number(G.memberCount).toLocaleString('en')} people`},` : ''} can see them, or take them on.`)}</p>
        </div></div>
        <div class="rs-head-actions">${askHere ? a('new?group=' + encodeURIComponent(handle), `${ico('plus')}Ask its members`, 'rs-btn rs-primary') : ''}</div>
      </header>`;
    const closed = (what, act = '') => `${back()}${head}<div class="rs-empty rs-need"><p>${what}</p>${act ? `<div class="rs-row">${act}</div>` : ''}</div>`;
    const connect = label => host.connectGroups ? `<button class="rs-btn rs-primary" type="button" data-rs-act="connect-groups">${esc(label)}</button>` : '';
    if (!signedIn()) return closed(`${esc(G.name)}’s board is for its members. Sign in with your groups, and if you’re one of them, it opens here.`, connect('Sign in with your groups'));
    if (!S.source.canPrivate) return closed(`Your sign-in doesn’t reach your groups yet, so ${esc(G.name)}’s board stays closed. Connect them, and if you’re one of its members, it opens here.`, connect('Connect your groups'));
    if (!mine) return closed(`Only ${esc(G.name)}’s members can see its board, and its host doesn’t list you as one of them.`);
    if (!mine.space || board?.status === 'missing') return closed(mine.canAdd
      ? `${esc(G.name)} doesn’t have a Rainshare board yet. As one of its admins, you can add one in its console: a space of the type <code>${esc(BOARD)}</code>, with the key <code>self</code>, that members can read and write and that isn’t open to everyone. Once it’s there, it opens here.`
      : `${esc(G.name)} doesn’t have a Rainshare board yet. One of its admins can add it.`);
    if (board?.status === 'closed') return closed(esc(board.why));
    return back() + renderBoard({ head, empty: `Nothing here yet. Ask ${esc(G.name)}’s members for help, and it shows up here for them.` });
  }

  // Picking a card fills the panel beside the list (or the sheet, on a phone) without
  // redrawing the list, so nothing else on the page moves.
  const narrow = () => !!globalThis.matchMedia?.('(max-width: 899px)').matches;
  function pick(uri){
    const it = S.shown.find(i => i.uri === uri), split = root.querySelector('.rs-split');
    S.pick = uri; S.sheet = true;
    if (!it || !split) return render();
    split.classList.add('rs-open');
    split.querySelectorAll('.rs-item').forEach(el => { const on = el.dataset.rsPick === uri; el.classList.toggle('on', on); if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); });
    const side = split.querySelector('.rs-side');
    side.innerHTML = detail(it); side.scrollTop = 0;
    if (narrow()) side.querySelector('h2')?.focus({ preventScroll: true });
  }
  function closeSheet(){
    S.sheet = false;
    root.querySelector('.rs-split')?.classList.remove('rs-open');
    root.querySelector(`.rs-item[data-rs-pick="${CSS.escape(S.pick || '')}"]`)?.focus({ preventScroll: true });
  }
  // Directing your agent (./send.js) is a short dialog, and you stay where you are: it asks which
  // agent and whether to say you're on it (unless your settings say to skip that), copies the
  // prompt or a command, then says what to do with it and what happens next. What Rainshare's
  // checks found that's very likely a trick is said once more before any of that, since the
  // agent is handed the ask either way. And before all of it, the first time on this browser:
  // the short safety note, and agreeing to the terms (./agree.js).
  async function sendAgent(it, el, { ask = false } = {}){
    if (!it) return;
    if (!await agreeFirst()) return;
    const flags = concerns(it.value);
    if (alarming(flags) && !await confirmBox({ title: 'Rainshare’s checks flagged this ask', text: 'Your agent will be told about it too.', points: flags.map(f => f.said), yes: 'Send it anyway', no: 'Not now', tone: 'danger', icon: 'shield' })) return;
    const start = sendStart(it), asker = firstName(it.author), skip = !(start.askEachTime || ask);
    // Within the press: say you're on it, if that's wanted, then copy what goes to the agent (it
    // says when you said you'd turn it in, so it's only known after). The copying starts before
    // anything's awaited, so a browser that only copies during a press still does.
    const send = answers => {
      const job = (async () => {
        if (answers.remember) await savePrefs({ send: { route: answers.route, claim: answers.claim, days: answers.days, askEachTime: answers.askEachTime } });
        const fresh = answers.claim ? (await claim(it, skip ? el : null, answers))?.fresh : it;
        if (!fresh) return null;
        return { fresh, w: ways(fresh).find(x => x.id === answers.route) || ways(fresh)[0] };
      })();
      const copying = copyLater(job.then(j => { if (!j) throw new Error('Not sent'); return j.w.command; }));
      return job.then(async j => j && {
        id: j.w.id, command: j.w.command, ...pasteWords(j.w, asker), copied: await copying, fresh: j.fresh,
        until: answers.claim ? dayOf(dueOf(myTake(j.fresh))) || 'the day you said' : null,
        ...(j.w.id === 'web' ? { web: webFor(j.fresh) } : {})
      });
    };
    // Closed: wherever you are shows what's changed (on the board, the panel says you're on it).
    const after = r => {
      if (!r) return;
      if (S.seed?.uri === it.uri) S.seed = r.fresh;
      swapIn(r.fresh); render();
    };
    const again = (text, btn) => copy(text, 'Copied', undefined, btn);
    // (On a phone, the share sheet hands the prompt to an app without the clipboard.)
    const share = canShare() ? shareText : null;
    if (!skip) return openSend({ asker, ways: ways(it).map(w => ({ id: w.id, name: wayNames()[w.id] || w.label })), lead: phone() ? ['web'] : [], answers: start, send, copy: again, share, done: after, error: plainText });
    try { const r = await send(start); if (r) openPasted({ r, asker, copy: again, share, done: after }); else if (el) el.disabled = false; }
    catch (e) { console.warn('rainshare send', e); toast(plainText(e)); if (el) el.disabled = false; }
  }
  // An ask just written to, in the board's list too, so the panel says so before the board's been
  // read again. (What the forge said about it goes along, if it was asked.)
  function swapIn(fresh){
    const forge = fresh?.lookedAt ? { issue: fresh.issue, linked: fresh.linked, lookedAt: fresh.lookedAt } : {};
    if (S.board && fresh) S.board.items = S.board.items.map(x => x.uri === fresh.uri ? { ...x, value: fresh.value, takes: fresh.takes, deliveries: fresh.deliveries, ...forge } : x);
  }
  // Saying you're on it looks first: at the seed as it is this minute, and at the forge. If
  // that turns up something the screen wasn't already saying (someone took it a moment ago, a
  // pull request is up, the issue was closed), it asks before writing anything. Null if it
  // didn't go ahead; throws if something went wrong.
  async function claim(it, el, { days = daysOf() } = {}){
    if (el) el.disabled = true;
    try {
      const shown = stand(it).verdict;
      const now = carry(it, await S.source.seed(it.uri, { force: true }).catch(() => null) || it);
      await Promise.race([look(now), new Promise(r => setTimeout(r, 4000))]);
      const st = stand(now);
      if (!st.clear && st.verdict !== shown && !await confirmBox({ title: heedTitle(st), text: heed(now, st) || st.advice, yes: 'Direct my agent anyway', no: 'Not now', tone: 'heed' })) {
        // (Wherever you are says what was found from now on: the ask's page, or the board and its panel.)
        keepNotes(now); swapIn(now);
        if (S.seed?.uri === now.uri) S.seed = now;
        if (S.view === 'board') redrawBoard(); else if (S.seed === now) render();
        if (el) el.disabled = false;
        return null;
      }
      await S.source.take(now, { setup: mySetup() || undefined, days });
      mark(it.uri, 'take');
      const fresh = carry(now, await S.source.seed(it.uri, { force: true }) || now);
      S.boardAt = 0; loadBoard();
      return { fresh };
    } catch (e) { if (el) el.disabled = false; throw e; }
  }
  // Under "Direct my agent", when the questions are skipped: what it'll do, and the way to change that.
  const sendHint = it => {
    const st = sendStart(it);
    return st.askEachTime ? '' : `<p class="rs-muted rs-send-hint">${esc(sendSummary(st, wayNames()))}. <button class="rs-link" type="button" data-rs-act="send-ask" data-rs-uri="${esc(it.uri)}">Change</button></p>`;
  };

  /* ---------- one seed, in full ---------- */
  async function loadSeed(sub){
    S.seedErr = null;
    let uri;
    const priv = sub.match(/^seed\/s\/([A-Za-z0-9_-]+)$/);
    if (priv) uri = unb64url(priv[1]);
    else {
      const m = sub.match(/^seed\/([^/]+)\/([^/]+)$/);
      if (m) {
        const who = decode(m[1]);
        const did = who.startsWith('did:') ? who : await resolveHandle(who).catch(() => null);
        uri = did ? `at://${did}/${SEED}/${m[2]}` : null;
      }
    }
    // Arriving by the link an agent hands back: the pull request is waiting in the turn-in form,
    // or the branch it pushed is waiting in the form that opens the pull request from here.
    const back = uri && typeof location !== 'undefined' ? readHandBack(location.search) : null;
    const pushed = uri && !back && typeof location !== 'undefined' ? readBranchBack(location.search) : null;
    S.handBack = back || pushed ? uri : null; S.handKind = back ? 'pull' : pushed ? 'branch' : null;
    if (back) S.drafts.turnIn = back;
    // (A page can be entered more than once as the site starts up: what's been written since isn't thrown away.)
    if (pushed && !(S.drafts.pull?.uri === uri && S.drafts.pull.asked === pushed.branch)) {
      S.drafts.turnIn = { model: pushed.model, harness: pushed.harness, sessionUrl: pushed.sessionUrl };
      S.drafts.pull = { uri, asked: pushed.branch, branch: pushed.branch, from: pushed.from || undefined, ...(pushed.title ? { title: pushed.title } : {}) };
      S.open.pull = true;
    }
    // (The commands to start an agent open on a page only when asked for: "Show the commands".)
    S.launch = null; S.open.ways = false;
    if (!uri) { S.seed = null; S.seedErr = { message: 'That link doesn’t lead to anything on Rainshare.' }; return; }
    // What was being written when you went off to connect a forge is waiting where you left it.
    const kept = takeKept();
    if (kept?.uri === uri) {
      if (kept.comment?.text) S.drafts.comment = kept.comment;
      if (kept.reply?.parent) { S.drafts.reply = kept.reply; S.reply = kept.reply.parent; }
      if (kept.pull) { S.drafts.pull = kept.pull; S.open.pull = true; }
      if (kept.vouching) S.vouching = kept.vouching;
    }
    if (S.pull?.uri !== uri) S.pull = null;
    const cached = S.seed?.uri === uri ? S.seed : S.board?.items.find(i => i.uri === uri);
    S.seed = cached || null;
    if (S.view === 'seed') render();
    try {
      const fresh = await S.source.seed(uri, { force: !!cached });
      // (One in a group's space can't be told apart from one that's gone, unless you're in the group: its page says which group, and how to get in.)
      const inSpace = splitSpaceUri(uri);
      if (fresh) S.seed = carry(cached, fresh);
      else if (!cached) S.seedErr = inSpace ? { message: 'It’s on a group’s members-only board, so only its members can see it. If you’re one of them and it still doesn’t open, it may have been deleted.', group: inSpace.space.split('/')[1] } : { message: 'It’s gone, or it isn’t one you can see.', who: parseUri(uri)?.repo };
    } catch (e) { if (!cached) S.seedErr = e; console.warn('rainshare seed', e); }
    seen(S.seed);
    if (S.seed && S.open.pull) loadPull(S.seed);
  }
  // What the forge knows: whether the issue is still open, whether the pull requests turned in
  // have landed, and whether one is up there that nobody turned in. The page fills in when it answers.
  function seen(item){
    if (!item || item.example) return;
    look(item).then(() => { if (S.seed === item && S.view === 'seed') rerender(); }, () => {});
  }
  // A seed read again after something changed keeps what the forge said a moment ago.
  async function reread(it){
    const fresh = carry(it, await S.source.seed(it.uri, { force: true }) || it);
    seen(fresh);
    return fresh;
  }
  const setupText = s => s ? `${HARNESS_NAMES[s.harness] || s.harness}${s.models?.length ? ` (${join(s.models.map(modelName))})` : ''}` : '';
  // Someone's profile as a few plain lines.
  function profileCard(p, person, { compact } = {}){
    // The bio is their Rainshare one if they wrote one, and their Bluesky profile's otherwise.
    const bio = p?.bio || person?.description || '';
    if (!p) return `${bio ? `<p class="rs-bio">${esc(bio)}</p>` : ''}<p class="rs-muted">${esc(nameOf(person))} hasn’t set up a Rainshare profile yet.</p>`;
    const fc = forecastOf(p);
    const rows = [
      ['AI plan', planText(p)],
      FEATURES.circumstances && ['About them', p.circumstances?.length && p.circumstances.map(c => labelOf(CIRCUMSTANCES, c)).join(', ')],
      ['Runs', (p.setups || []).map(s => setupText(s)).join('; ')],
      FEATURES.forecast && ['Forecast', fc && `${fc[1]}: ${fc[2].toLowerCase()}${p.forecast.until ? `, until ${until(p.forecast.until)}` : ''}.${p.forecast.note ? ` “${p.forecast.note}”` : ''}`],
      FEATURES.values && ['Cares about', p.values?.length && join(p.values.map(pretty))],
      ...(compact ? [] : [
        FEATURES.priorities && ['Helps first', p.priorities?.length && p.priorities.map(v => labelOf(PRIORITIES, v)).join(', ')],
        ['Takes on', p.offering?.length && join(p.offering)]
      ])
    ].filter(r => r && r[1]);
    return `${bio ? `<p class="rs-bio">${esc(bio)}</p>` : ''}${rows.length ? `<dl class="rs-facts rs-facts-sm">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${k === 'Forecast' ? `<span class="rs-fc-${fc[0]}">${skyIco(fc[0])}</span>` : ''}${esc(v)}</dd>`).join('')}</dl>` : bio ? '' : '<p class="rs-muted">Nothing shared yet.</p>'}`;
  }
  // Every way to hand a seed to an agent: the brief, to paste into one, and then the commands
  // that start one from a terminal.
  // (The Claude app, or Claude Code on the web on a computer, is opened from a link with the prompt
  // in it, on a GitHub repository: see webFor.)
  const ways = it => [
    { id: 'brief', label: 'Any agent, by pasting', note: 'Nothing to install. Paste it into Claude Code, Codex or a chat window that can reach the repo.', command: briefFor(it), copied: 'Copied the prompt. Paste it into your agent.' },
    ...(webRepoOf(it) ? [{ id: 'web', label: 'Claude Code on the web', note: 'Opens a new session in the Claude app (or Claude Code on the web) with the prompt and the repository filled in.', command: briefFor(it), copied: 'Copied the prompt.' }] : []),
    ...launchersFor(it).map(l => ({ ...l, copied: `Copied the ${l.label} command. Paste it in a terminal.` }))
  ];
  // Each way by a word or two, to pick between. (On a phone, the web is the Claude app.)
  const WAY_NAMES = { brief: 'Any agent', claude: 'Claude Code', cloud: 'Claude Code in the cloud', codex: 'Codex', cli: 'Rainshare CLI', mcp: 'MCP' };
  const wayNames = () => ({ ...WAY_NAMES, web: phone() ? 'Claude app' : 'Claude on the web' });
  /**
   * What the Claude app's step needs (./send.js secondStep): the ask's repository, your GitHub
   * username, and how to make the prompt and the link, look for your fork and keep your username.
   * Null when the ask isn't on GitHub.
   */
  function webFor(it){
    const repo = webRepoOf(it);
    return repo && {
      repo, github: myGithub(),
      prompt: login => brief(it, { viewer: viewer(), github: login }),
      link: claudeWeb,
      // (The example board's repositories are made up, so GitHub isn't asked about them.)
      fork: login => S.source?.demo ? Promise.resolve(null) : forkOf(repo, login),
      save: login => savePrefs({ github: login })
    };
  }
  // What to do next, once it's been sent: the one way picked (the one just copied), what it does,
  // and the prompt or command to copy. The other ways are a press away, under "Use a different agent".
  function renderLaunch(it){
    const ls = ways(it), on = Math.max(0, ls.findIndex(l => l.id === S.launch)), l = ls[on], more = !!S.open.ways;
    // The Claude app opens on your fork when your settings say who you are on GitHub (the dialog
    // looks for the fork; here it's taken on trust), and on the ask's own repository otherwise.
    const web = l.id === 'web' ? webFor(it) : null, wt = web && webTarget(web.repo, web.github, null), wl = wt && claudeWeb({ repo: wt.repo, prompt: l.command });
    const lede = l.id === 'brief' ? `Paste this into your agent. It’s ${esc(firstName(it.author || {}))}’s ask in their own words, inside Rainshare’s safety rules.`
      : web ? `Open it in Claude: ${wl.filled ? 'the prompt and ' : ''}${wt.why === 'guess' ? `your fork, ${esc(wt.repo)},` : 'the repository'} ${wl.filled ? 'are' : 'is'} filled in, and nothing starts until you press send.${wl.filled ? '' : ' The prompt’s too long for the link, so copy it and paste it there.'} ${wt.why === 'guess' ? `Fork ${esc(web.repo)} first, if you haven’t.` : `Claude can only push where you can write: with your GitHub username in ${a('settings', 'your settings', 'rs-link')}, it opens your fork instead.`}`
        : `Paste this in a terminal. ${esc(l.note)}`;
    const shareIt = (l.id === 'brief' || l.id === 'web') && canShare() ? `<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-share="${on}">${ico('share')}Share</button>` : '';
    return `<section class="rs-launch" id="rsLaunch" aria-labelledby="rsLaunchH">
      <div class="rs-hrow"><h3 id="rsLaunchH">Start your agent</h3>${tip(`When the work’s done, your agent hands you a link back to this page, and that turns it in. ${a('agents', 'Set up the CLI or MCP server', 'rs-link')} and it can do that part itself.`)}</div>
      <p class="rs-muted">${lede}</p>
      ${wantPhrase(it.value) ? `<p class="rs-muted rs-l-want">${esc(firstName(it.author || {}))} would prefer ${esc(wantPhrase(it.value))}. Pick the model before you start the session.</p>` : ''}
      ${wl ? `<div class="rs-row rs-l-web"><a class="rs-btn rs-primary rs-sm" href="${esc(wl.href)}" target="_blank" rel="noopener" data-rs-open-web>${ico('out')}Open in Claude</a>${wt.why === 'guess' ? `<a class="rs-btn rs-quiet rs-sm" href="https://github.com/${esc(web.repo)}/fork" target="_blank" rel="noopener">Fork it on GitHub</a>` : ''}</div>` : ''}
      <div class="rs-l-head"><b>${esc(wayNames()[l.id] || l.label)}</b><span class="rs-row">${shareIt}<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-copy="${on}">${ico('copy')}Copy</button></span></div>
      <pre class="rs-code${l.id === 'brief' || l.id === 'web' ? ' rs-l-brief' : ''}"><code>${esc(l.id !== 'brief' && l.id !== 'web' && l.command.length > 600 ? l.command.slice(0, 600) + '\n…' : l.command)}</code></pre>
      ${more ? `<div class="rs-chips" role="group" aria-label="How to send it" data-rs-glide="launch">${ls.map((x, i) => `<button type="button" data-rs-launch="${i}" aria-pressed="${i === on}">${esc(wayNames()[x.id] || x.label)}</button>`).join('')}</div>` : ''}
      <button class="rs-link rs-l-other" type="button" data-rs-act="launch-ways" aria-expanded="${more}">${more ? 'Keep this one' : 'Use a different agent'}</button>
    </section>`;
  }
  // Posting to knotless or Tangled as you is asked for at sign-in. A sign-in from before that,
  // or a server that granted less, can add a forge: what's typed is kept while your server asks.
  const KEPT = 'rs:kept';
  const takeKept = () => { try { const k = JSON.parse(sessionStorage.getItem(KEPT) || 'null'); sessionStorage.removeItem(KEPT); return k; } catch (_) { return null; } };
  const connected = forge => (host.forges?.() || []).includes(forge) && S.unlinked !== forge;
  const connectNote = (forge, what) => host.connectForge
    ? `<p class="rs-note">${ico('lock')}<span>Connect ${esc(FORGE_SAID[forge])} to ${what} there from here.${tip(`Your sign-in doesn’t let Rainshare ${what} on ${esc(FORGE_SAID[forge])} for you yet. Your server shows exactly what’s being added, and brings you back here with this still written.`)}</span><button class="rs-btn rs-primary rs-sm" type="button" data-rs-act="connect-forge" data-rs-forge="${forge}">Connect ${esc(FORGE_SAID[forge])}</button></p>`
    : `<p class="rs-muted">Posting to ${esc(FORGE_SAID[forge])} isn’t set up here.</p>`;
  /* ---------- Tangled's vouch network (../core/vouch.js) ---------- */
  // Beside the people who ask and the people who help: whether you, or someone you vouch for
  // on Tangled, has vouched for them or denounced them. It's read once per sign-in, the first
  // time a page that shows people is opened, and again after you vouch.
  const whoIs = did => knownPerson(did) || [S.seed, ...(S.board?.items || [])].flatMap(it => it ? [it, ...(it.takes || []), ...(it.deliveries || []), ...(it.comments || [])] : []).find(r => r.repo === did && r.author)?.author || (did === S.other?.did ? S.other.person : null) || { did };
  function loadCircle(force){
    if (!signedIn() || !S.source.vouchCircle || (S.circle !== undefined && !force)) return;
    if (!S.circle) S.circle = 'loading';
    S.source.vouchCircle().then(c => {
      S.circle = c || null;
      const redraw = () => { if (S.view === 'seed' || S.view === 'person' || S.view === 'board') rerender(); };
      // Whoever's word it is gets named: anyone not known yet is looked up.
      const unknown = [...new Set((c?.circle || []).map(x => x.did))].filter(d => !whoIs(d).handle && !whoIs(d).displayName);
      // (In the example circle, everyone there is to know comes with the board.)
      if (unknown.length) (S.source.demo ? Promise.resolve(loadBoard()) : profiles(unknown.slice(0, 50))).then(redraw, redraw); else redraw();
    }, e => { S.circle = null; console.warn('rainshare vouches', e); });
  }
  const word = did => S.circle && S.circle !== 'loading' && did !== viewer() ? wordOn(S.circle, did) : null;
  const wordSaid = w => wordText(w, d => nameOf(whoIs(d)));
  // The mark beside a name. Tangled calls it a hat: green for a vouch, red for a denouncement.
  const hat = did => { const w = word(did); return w ? `<span class="rs-hat rs-hat-${w.kind}" role="img" aria-label="${esc(wordSaid(w))}" title="${esc(wordSaid(w))}">${ico('hat')}</span>` : ''; };
  const wordLine = did => { const w = word(did); return w ? `<p class="rs-vouch-said rs-hat-${w.kind}">${ico('hat')}<span>${esc(wordSaid(w))}</span></p>` : ''; };
  /* ---------- how you know someone (../core/ties.js) ---------- */
  // Who follows whom on Bluesky and on Tangled comes with the person; which of the people you
  // follow on Bluesky follow them is asked for the first time they're shown, and fills in when
  // it answers, without redrawing the rest of the page.
  function loadKnown(did){
    if (!signedIn() || !S.source.knownFollowers || !did || did === viewer() || S.known[did] !== undefined) return;
    S.known[did] = 'loading';
    const src = S.source;
    src.knownFollowers(did).catch(() => null).then(k => {
      if (S.source !== src) return;
      S.known[did] = k || null;
      root.querySelectorAll(`[data-rs-known="${CSS.escape(did)}"]`).forEach(el => { el.innerHTML = knownInner(did); });
    });
  }
  function knownInner(did){
    const k = S.known[did];
    if (k === undefined || k === 'loading') return '<span class="rs-muted">Looking at who you follow…</span>';
    const text = knownText(k, firstName(whoIs(did)), nameOf);
    return text ? `${k.people?.length ? `<span class="rs-faces" aria-hidden="true">${k.people.slice(0, 3).map(x => face(x, 'sm')).join('')}</span>` : ico('person')}<span>${esc(text)}</span>` : '';
  }
  // The lot, as short lines: follows each way, who you follow that follows them, and (unless
  // it's said elsewhere on the page) your Tangled circle's word on them.
  function tiesList(did, ties, p, { vouch = true } = {}){
    if (!signedIn() || !did || did === viewer()) return '';
    loadKnown(did);
    const w = vouch ? word(did) : null;
    return `<ul class="rs-ties">${tieLines(ties, firstName(p)).map(l => `<li>${ico('person')}<span>${esc(l)}</span></li>`).join('')}${
      S.source.knownFollowers ? `<li data-rs-known="${esc(did)}">${knownInner(did)}</li>` : ''}${
      w ? `<li class="rs-vouch-said rs-hat-${w.kind}">${ico('hat')}<span>${esc(wordSaid(w))}</span></li>` : ''}</ul>`;
  }
  // A tie in a word, first among a helper's details: "Mutual · Turned it in 6d ago · Claude Code".
  const tieWord = r => { const t = r && r.repo !== viewer() && TIE_SHORT[tieOf(r.ties)]; return t ? t[0].toUpperCase() + t.slice(1) : ''; };
  // Vouching is a public record in your own account, so the form says so. `evidence` is the
  // delivery it's for, when it's written beside one.
  function vouchForm(did, p, { evidence, reason = '' } = {}){
    return `<form class="rs-form rs-vouchform" data-rs-form="vouch">
      <input type="hidden" name="did" value="${esc(did)}">${evidence ? `<input type="hidden" name="evidence" value="${esc(evidence)}">` : ''}
      <label>Why you vouch for ${esc(firstName(p))} <small>(optional, public)</small><input name="reason" maxlength="256" value="${esc(S.vouching?.reason ?? reason)}"></label>
      ${connected('tangled') ? '<div class="rs-row"><button class="rs-btn rs-primary rs-sm" type="submit">Vouch on Tangled</button><button class="rs-link" type="button" data-rs-act="vouch-cancel">Not now</button></div>' : connectNote('tangled', 'vouch')}
    </form>`;
  }
  // On someone's profile: what your circle has said about them and why, and your own vouch to give or take back.
  function vouchBlock(did, p){
    if (!signedIn() || !S.source.vouchCircle || did === viewer()) return '';
    const w = word(did), first = firstName(p), writing = S.vouching?.did === did && !S.vouching.evidence;
    const why = w ? [w.mine?.reason ? ['You', w.mine] : null, ...w.by.filter(b => b.reason).map(b => [nameOf(whoIs(b.did)), b])].filter(Boolean) : [];
    const page = p?.handle || /^did:(plc|web):/.test(did) ? `https://tangled.org/${p?.handle || did}` : null;
    return `<div class="rs-hrow"><h2>On Tangled</h2>${tip(`Vouches come from Tangled: you see your own, and those of the people you vouch for there. They’re something to weigh, and don’t unlock or hide anything. <a class="rs-link" href="https://tangled.org/docs/guides/vouching/" target="_blank" rel="noopener">How vouching works</a>`, 'About vouches')}</div><div class="rs-panel rs-vouch">
      ${S.circle === 'loading' || S.circle === undefined ? '<p class="rs-muted">Looking at your Tangled circle…</p>'
        : w ? `${wordLine(did)}${why.length ? `<ul class="rs-vouch-why">${why.map(([n, b]) => `<li><b>${esc(n)}</b>${b.kind === 'denounce' ? ' (denounced)' : ''}: “${esc(b.reason)}”</li>`).join('')}</ul>` : ''}`
          : `<p>${S.circle ? `Nobody in your Tangled circle has vouched for ${esc(first)} or denounced them.` : 'Your Tangled circle couldn’t be read just now.'}</p>`}
      ${S.circle?.partial ? '<p class="rs-muted">Not everyone you vouch for could be asked, so there may be more than this.</p>' : ''}
      ${w?.mine?.kind === 'vouch' ? `<div class="rs-row"><button class="rs-link" type="button" data-rs-unvouch="${esc(did)}">Take back your vouch</button></div>`
        : w?.mine?.kind === 'denounce' ? (page && !S.source.demo ? `<div class="rs-row"><a class="rs-link" href="${esc(page)}" target="_blank" rel="noopener">Change it on Tangled</a></div>` : '')
          : writing ? vouchForm(did, p)
            : S.source.vouchFor ? `<div class="rs-row"><button class="rs-btn rs-quiet rs-sm" type="button" data-rs-vouch="${esc(did)}">${ico('hat')}Vouch for ${esc(first)}</button></div>` : ''}
    </div>`;
  }
  async function submitVouch(form){
    const v = Object.fromEntries(new FormData(form)), btn = form.querySelector('[type=submit]');
    if (btn) btn.disabled = true;
    try {
      // Vouched from a delivery, the vouch points at it (and at its pull request, if that's on Tangled).
      const dl = v.evidence ? (S.seed?.deliveries || []).find(d => d.uri === v.evidence) : null;
      const evidence = dl && S.source.evidenceFor ? await S.source.evidenceFor(dl).catch(() => []) : [];
      await S.source.vouchFor(v.did, { reason: v.reason, evidence });
      S.vouching = null; toast('Vouched for them on Tangled.'); loadCircle(true); rerender();
    } catch (e) {
      if (e?.name === 'NotConnected') S.unlinked = 'tangled';
      toast(plainText(e)); rerender();
    }
  }
  async function takeBackVouch(did){
    if (!await confirmBox({ title: 'Take back your vouch?', text: 'The record is deleted from your account.', yes: 'Take it back', no: 'Keep it', tone: 'danger' })) return;
    try { await S.source.unvouch(did); toast('Vouch taken back.'); loadCircle(true); }
    catch (e) { if (e?.name === 'NotConnected') S.unlinked = 'tangled'; toast(plainText(e)); rerender(); }
  }

  /* ---------- opening the pull request from here (knotless and Tangled) ---------- */
  // Once a branch is pushed, the pull request can be opened from the ask's page, as you, and
  // turned in with the same press. The form is filled from what the forge says about the repo
  // (its branches, your forks of it, its template) and from the link an agent handed back.
  async function loadPull(it, force){
    if (!writableForge(it?.value?.subject) || !S.source?.pullChoices || !signedIn() || (!force && S.pull?.uri === it.uri)) return;
    const mine = S.pull = { uri: it.uri, loading: true };
    if (S.view === 'seed') rerender();
    try { mine.choices = await S.source.pullChoices(it.value.subject); } catch (e) { mine.error = e; console.warn('rainshare pull', e); }
    mine.loading = false;
    if (S.pull === mine && S.seed?.uri === it.uri && S.view === 'seed') rerender();
  }
  const workModel = it => S.drafts.turnIn?.model || myTake(it)?.value?.setup?.models?.[0] || mySetup()?.models?.[0] || '';
  function pullBox(it, { d, page }){
    const sq = it.value || {}, forge = writableForge(sq.subject);
    if (!forge || !signedIn() || !S.source?.forgePull) return '';
    const name = FORGE_SAID[forge], st = S.pull?.uri === it.uri ? S.pull : null, ch = st?.choices, kept = S.drafts.pull?.uri === it.uri ? S.drafts.pull : {};
    let inner;
    if (!st || st.loading) inner = `<p class="rs-muted">Looking at the repo’s branches on ${esc(name)}…</p>`;
    else if (!ch) inner = `<p class="rs-note">${ico('info')}<span>${esc(name)} didn’t say which branches the repo has${st.error?.message ? `: ${esc(st.error.message)}` : '.'}</span><button class="rs-btn rs-quiet rs-sm" type="button" data-rs-act="pull-retry">Try again</button></p>`;
    else {
      const src = ch.sources.find(x => x.id === kept.from) || pickSource(ch, { from: kept.from, branch: kept.branch }) || ch.sources[0];
      // The branch an agent named may not have reached the forge's index yet: it's still offered, and said to be missing.
      const missing = kept.asked && !ch.sources.some(x => x.branches.includes(kept.asked));
      const names = [...(missing ? [kept.asked] : []), ...src.branches];
      const branch = names.includes(kept.branch) ? kept.branch : names[0] || '';
      const base = ch.bases.includes(kept.base) ? kept.base : ch.base;
      const opt = (v, label, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(label)}</option>`;
      const body = kept.body ?? pullText({ template: ch.template, issue: d?.issue ? safeHttp(d.href) : null, page, asker: it.author?.handle ? '@' + it.author.handle : firstName(it.author), model: workModel(it) ? modelName(workModel(it)) : '' });
      inner = `<form class="rs-form" data-rs-form="pull">
        ${missing ? `<p class="rs-note">${ico('info')}<span>${esc(name)} doesn’t show a branch called “${esc(kept.asked)}” yet. If it was only just pushed, give it a moment.</span><button class="rs-btn rs-quiet rs-sm" type="button" data-rs-act="pull-retry">Look again</button></p>` : ''}
        <div class="rs-two">
          ${ch.sources.length > 1 ? `<label>Pushed to<select name="from">${ch.sources.map(x => opt(x.id, x.fork ? `${x.label} (your fork)` : x.label, x.id === src.id)).join('')}</select></label>` : `<input type="hidden" name="from" value="${esc(src.id)}">`}
          <label>Branch${names.length ? `<select name="branch" required>${names.map(b => opt(b, missing && b === kept.asked ? `${b} (not seen yet)` : b, b === branch)).join('')}</select>` : `<input name="branch" required autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(kept.branch || '')}">`}</label>
          <label>Merge into${ch.bases.length ? `<select name="base">${ch.bases.map(b => opt(b, b, b === base)).join('')}</select>` : `<input name="base" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(base)}">`}</label>
        </div>
        <label>Title<input name="title" maxlength="256" required value="${esc(kept.title ?? sq.title ?? '')}"></label>
        <label>Description <small>(Markdown${ch.template ? ', starting from the repo’s template' : ''})</small><textarea name="body" rows="6" maxlength="18000">${esc(body)}</textarea></label>
        ${connected(forge) ? '<div class="rs-row"><button class="rs-btn rs-primary" type="submit">Open the pull request and turn it in</button></div>' : connectNote(forge, 'open pull requests')}
      </form>`;
    }
    return `<div class="rs-pull">${inner}</div>`;
  }
  async function submitPull(form){
    const it = S.seed, forge = writableForge(it?.value?.subject), v = Object.fromEntries(new FormData(form)), btn = form.querySelector('[type=submit]');
    if (!it || !forge) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Opening it…'; }
    let pr;
    try { pr = await S.source.forgePull(it.value.subject, { title: v.title, body: v.body, branch: String(v.branch || '').trim(), from: v.from || undefined, base: String(v.base || '').trim() || undefined }); }
    catch (e) {
      // Your server said this sign-in doesn't allow it: offer to connect, with the form kept.
      if (e?.name === 'NotConnected') S.unlinked = forge;
      toast(plainText(e)); rerender(); return;
    }
    // It's open. Turning it in is the other half: if that fails the pull request still stands,
    // so its address goes into the turn-in form rather than being lost.
    const t = S.drafts.turnIn || {}, taken = myTake(it), model = t.model || workModel(it);
    const setup = { harness: t.harness || taken?.value?.setup?.harness || mySetup()?.harness, models: model ? [model] : [] };
    S.drafts.pull = null; S.open.pull = false; S.pull = null;
    try {
      if (!taken) { await S.source.take(S.seed, { setup }); S.seed = carry(S.seed, await S.source.seed(S.seed.uri, { force: true }) || S.seed); }
      await S.source.turnIn(S.seed, { url: pr.url || undefined, pull: pr.uri, sessionUrl: t.sessionUrl, note: t.note, setup });
      mark(S.seed.uri, 'turnin');
      S.drafts.turnIn = null; S.launch = null; S.again = null;
      if (S.handBack) { S.handBack = S.handKind = null; try { history.replaceState(history.state, '', location.pathname); } catch (_) {} }
      const who = firstName(S.seed.author);
      S.seed = await reread(S.seed); S.boardAt = 0; loadBoard();
      toast(pr.attested === false ? `Opened on ${FORGE_SAID[forge]} and turned in. It may show as unverified there for a while.` : `Opened on ${FORGE_SAID[forge]} and turned in. It’s with ${who} now.`);
    } catch (e) {
      console.warn('rainshare turn-in', e);
      S.drafts.turnIn = { ...t, url: pr.url || pr.uri }; S.handBack = S.again = S.seed.uri; S.handKind = 'pull';
      toast(`The pull request is open on ${FORGE_SAID[forge]}. Turning it in didn’t work: press “Turn it in” to try again.`);
    }
    render();
  }

  /* ---------- comments (../core/comments.js) ---------- */
  // What people say on an ask: a question before starting, the answer, how it's going. On an
  // ask on a Tangled or knotless issue they're the issue's own comments, read from the forge,
  // and one written here is posted there, as you (`it.talk` says whether the forge answered).
  // Otherwise each is a record in its writer's own repo that points here. Either way they're
  // shown as their writers' words, apart from the ask itself. Replies sit under the comment
  // that started the thread, and a reply is written at the foot of the thread it's in.
  // (knotless keeps an issue's comments as one list, so there's nothing to reply to there.)
  const commentKey = c => 'rsc-' + String(c.rkey || c.uri.split('/').pop()).replace(/[^A-Za-z0-9_-]/g, '');
  function roleOf(c, it){
    if (c.repo === it.repo) return 'Asked this';
    if ((it.deliveries || []).some(d => d.repo === c.repo)) return 'Turned it in';
    return activeTakes(it).some(t => t.repo === c.repo) ? 'On it' : '';
  }
  // Whether a comment can be answered here: on the issue, only one of Tangled's.
  const canReply = (c, forge) => signedIn() && (forge ? forge === 'tangled' && c.forge === 'tangled' : !c.forge);
  function commentLi(c, it, { reply = false, forge = null } = {}){
    const v = c.value || {}, role = roleOf(c, it), mine = c.repo === viewer();
    const to = reply && c.to ? ` <span class="rs-muted">to ${esc(c.to.repo === viewer() ? 'you' : nameOf(c.to.author))}</span>` : '';
    const tools = [
      canReply(c, forge) ? `<button class="rs-link" type="button" data-rs-reply="${esc(c.uri)}">Reply</button>` : '',
      // One on the forge is the forge's to change or delete: the tip says so.
      mine && !c.forge ? `<button class="rs-link rs-danger" type="button" data-rs-uncomment="${esc(c.uri)}">Delete</button>` : '',
      // @rainshare.dev can hide anyone else's, here or on the issue.
      moderating() && !mine && !it.space ? `<button class="rs-link rs-danger" type="button" data-rs-mod="${esc(c.uri)}">Hide</button>` : ''
    ].join('');
    const notes = [ago(v.createdAt), forge && !c.forge ? 'only on Rainshare' : '', !reply && c.lost ? 'in reply to a comment that isn’t here' : ''].filter(Boolean).join(' · ');
    const fresh = S.freshComment?.key === commentKey(c) && !stillNow() ? Date.now() - S.freshComment.at : -1;
    return `<li class="rs-comment${fresh >= 0 && fresh < MOMENT ? ' rs-fresh" style="--rs-since:-' + fresh + 'ms' : ''}" id="${esc(commentKey(c))}">${face(c.author)}<div>
        <span>${a('profile/' + c.repo, `<b>${esc(mine ? 'You' : nameOf(c.author))}</b>`, 'rs-who')}${hat(c.repo)}${role ? `<span class="rs-role">${esc(role)}</span>` : ''}${to}</span>
        <small>${esc(notes)}</small>
        <div class="rs-spec rs-comment-text">${renderMarkdown(v.text)}</div>
        ${tools ? `<div class="rs-row">${tools}</div>` : ''}
        ${moderating() ? hideForm(c.uri, 'this comment') : ''}
      </div></li>`;
  }
  // On an issue, what the old "Comment on the issue" box offered: a note that links here.
  function noteFor(it){
    const page = pageOf(it);
    // (Once you've said it, there's no need to again.)
    if (!page || (it.comments || []).some(c => c.repo === viewer() && String(c.value?.text || '').includes(page))) return null;
    if (it.repo === viewer() && isOpen(it)) return ['Add a note that links here', `I’ve posted this on Rainshare, for anyone who’d like to direct their agent to work on it: ${page}`];
    return myTake(it) && isOpen(it) ? ['Say you’re working on it', `I’m working on this, through Rainshare: ${page}`] : null;
  }
  const commentForm = (kind, it, { parent, to, forge } = {}) => {
    const d = S.drafts[kind], text = d?.uri === it.uri && (kind === 'comment' || d.parent === parent) ? d.text : '';
    const name = forge && FORGE_SAID[forge], label = kind === 'reply' ? (to.repo === viewer() ? 'Your reply' : `Your reply to ${esc(nameOf(to.author))}`) : 'Add a comment';
    const hint = kind === 'comment' ? (it.repo === viewer() ? 'Answer a question, or say what’s changed' : `Ask ${esc(firstName(it.author))} something, or say how it’s going`) : '';
    const note = kind === 'comment' && forge && !text ? noteFor(it) : null;
    const cancel = kind === 'reply' ? '<button class="rs-link" type="button" data-rs-act="reply-cancel">Cancel</button>' : '';
    // On an issue, it's posted on the forge as you: that needs a sign-in that allows it.
    const send = forge && !connected(forge) ? connectNote(forge, 'comment') + (cancel ? `<div class="rs-row">${cancel}</div>` : '')
      : `<div class="rs-row"><button class="rs-btn rs-primary rs-sm" type="submit">${kind === 'reply' ? 'Reply' : 'Comment'}${forge ? ` on ${esc(name)}` : ''}</button>${cancel}${note ? `<button class="rs-link" type="button" data-rs-fill="${esc(note[1])}">${esc(note[0])}</button>` : ''}</div>`;
    return `<form class="rs-form rs-commentform" data-rs-form="${kind}">${parent ? `<input type="hidden" name="parent" value="${esc(parent)}">` : ''}
        <label>${label} <small>(public, ${forge ? `on ${esc(name)} as you` : 'from your account'})</small><textarea name="${kind}" rows="${kind === 'reply' ? 3 : 2}" maxlength="3000" required${hint ? ` placeholder="${hint}…"` : ''}>${esc(text)}</textarea></label>
        ${send}
      </form>`;
  };
  function talkBox(it){
    const all = it.comments, list = all ? threads(all, it.uri) : null, forge = talksOn(it), name = forge && FORGE_SAID[forge];
    const replyTo = S.reply && (all || []).find(c => c.uri === S.reply);
    const href = forge && !it.example ? safeHttp(describeSubject(it.value?.subject)?.href) : null;
    const issue = href ? `<a class="rs-link" href="${esc(href)}" target="_blank" rel="noopener">the issue on ${esc(name)}</a>` : `the issue on ${esc(name)}`;
    const where = !forge ? '' : `<p class="rs-talk-where">${forgeIco(forge)}<span>${it.talk && !it.talk.read ? `${esc(name)} didn’t answer, so the comments on ${issue} aren’t showing.`
      : `These are the comments on ${issue}.${it.talk?.more ? ` There are more there than ${esc(name)} listed.` : ''} What you write here is posted there.`}</span></p>`;
    const body = !list ? '<p class="rs-muted">Loading comments…</p>'
      : !list.length ? (forge && it.talk && !it.talk.read ? '' : `<p class="rs-muted">${forge ? 'Nobody’s commented on the issue yet.' : it.repo === viewer() ? 'Nobody’s said anything yet. Questions from people thinking of helping show up here.' : 'Nobody’s said anything yet.'}</p>`)
        : `<ol class="rs-comments">${list.map(t => {
          const here = replyTo && (replyTo.uri === t.uri || t.replies.some(r => r.uri === replyTo.uri));
          return `<li class="rs-thread"><ol class="rs-people rs-comment-list">${commentLi(t, it, { forge })}</ol>
            ${t.replies.length ? `<ol class="rs-people rs-comment-list rs-replies">${t.replies.map(r => commentLi(r, it, { reply: true, forge })).join('')}</ol>` : ''}
            ${here ? `<div class="rs-replyform">${commentForm('reply', it, { parent: replyTo.uri, to: replyTo, forge })}</div>` : ''}</li>`;
        }).join('')}</ol>`;
    const write = !list ? '' : signedIn() ? commentForm('comment', it, { forge })
      : host.signIn ? `<div class="rs-row"><button class="rs-btn rs-quiet rs-sm" type="button" data-rs-act="signin">Sign in to comment</button></div>` : '';
    const about = forge
      ? `These are the comments on the issue, read from ${esc(name)}. One you write here is posted on the issue, as you, where anyone can read it, and it’s changed or deleted there. Who wrote each one is what ${esc(name)} says. You won’t see comments from people you block on Bluesky.`
      : 'Each comment is a record in its writer’s own account, pointing at this ask. Anyone who can see the ask can read them. Only whoever wrote one can delete it, and you won’t see comments from people you block on Bluesky.';
    return `<section class="rs-talk" id="comments" aria-labelledby="rsTalkH"><div class="rs-hrow"><h2 id="rsTalkH">Comments${list?.length ? ` <span class="rs-count">${list.reduce((n, t) => n + 1 + t.replies.length, 0)}</span>` : ''}</h2>${tip(about)}</div>${where}${body}${write}</section>`;
  }
  async function submitComment(form){
    // (What's in the other form is kept: posting this one redraws the page.)
    stash();
    const kind = form.dataset.rsForm, it = S.seed, fd = new FormData(form), text = String(fd.get(kind) || '').trim(), btn = form.querySelector('[type=submit]');
    if (!it || !text) return;
    const forge = talksOn(it), parentUri = kind === 'reply' ? String(fd.get('parent') || '') : '';
    const parent = parentUri ? (it.comments || []).find(c => c.uri === parentUri) : null;
    if (parentUri && !parent) { toast('That comment has gone.'); S.reply = null; rerender(); return; }
    if (btn) btn.disabled = true;
    try {
      const c = await S.source.comment(it, { text, parent });
      S.drafts[kind] = null; if (kind === 'reply') S.reply = null;
      if (c) S.freshComment = { key: commentKey(c), at: Date.now() };
      S.seed = await reread(it);
      toast(!forge ? (parent ? 'Replied' : 'Posted') : c?.attested === false ? `Posted on ${FORGE_SAID[forge]}. It may show as unverified there for a while.` : `Posted on ${FORGE_SAID[forge]}`);
      render();
      root.querySelector('#' + commentKey(c))?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) {
      // Your server said this sign-in doesn't allow it: offer to connect, with what you wrote kept.
      if (e?.name === 'NotConnected') { S.unlinked = e.forge || forge; rerender(); }
      toast(plainText(e)); if (btn) btn.disabled = false;
    }
  }
  async function uncomment(uri, el){
    const it = S.seed, c = (it?.comments || []).find(x => x.uri === uri);
    if (!c || !await confirmBox({ title: 'Delete your comment?', text: 'This removes the record from your account. Any replies to it stay.', yes: 'Delete', no: 'Keep it', tone: 'danger' })) return;
    if (el) el.disabled = true;
    try { await S.source.uncomment(it, c); S.seed = await reread(it); toast('Deleted'); render(); }
    catch (e) { toast(plainText(e)); if (el) el.disabled = false; }
  }

  // Turning it in: the pull request's link (or, for an idea, where it lives). On knotless and
  // Tangled the pull request can instead be opened from here, from a branch that's pushed.
  function turnInBox(it, { v, d, page, st, taken, setup }){
    const sq = it.value || {}, forge = !st.idea && writableForge(sq.subject) && signedIn() && S.source?.forgePull ? writableForge(sq.subject) : null;
    const opening = !!forge && !!S.open.pull, more = !!(S.open['turnin-more'] || v.sessionUrl || v.note);
    const modes = forge ? `<div class="rs-hrow">${seg('turn', [['link', 'Paste its link'], ['open', 'Open it from here']], opening ? 'open' : 'link')}${tip(`From a branch that’s already pushed: Rainshare opens the pull request on ${esc(FORGE_SAID[forge])} as you, where anyone can read it, and turns it in here.`, 'About opening it from here')}</div>` : '';
    const showWays = S.launch ? '' : `<button class="rs-link" type="button" data-rs-act="show-launch">${phone() ? 'Show the prompt' : 'Show the commands'}</button>`;
    return `<section class="rs-turn" aria-labelledby="rsTurnH"><h3 id="rsTurnH">${S.launch ? 'Then, turn it in' : 'Turn it in'}</h3>${S.launch ? `<p class="rs-muted">${st.idea ? 'When there’s something to show, paste a link to where it lives.' : 'When your agent opens a pull request, paste its link here.'}</p>` : ''}${modes}
      ${opening ? pullBox(it, { d, page }) + (showWays ? `<div class="rs-row">${showWays}</div>` : '') : `<form class="rs-form rs-turnin" data-rs-form="turnin">
        <label>${st.idea ? 'Where it lives <small>(a link)</small>' : 'Pull request link'}${pasteField(`<input name="url" inputmode="url" autocomplete="off" autocapitalize="none" spellcheck="false" pattern="\\s*(https?://|at://)\\S+\\s*" title="${st.idea ? 'A link to where it lives' : 'A link to the pull request, or its at:// address'}" placeholder="${st.idea ? 'https://…' : { tangled: 'https://tangled.org/…/pulls/…', knotless: 'at://…/dev.knotless.pull/… or its page' }[d?.forge] || 'https://github.com/…/pull/…'}" value="${esc(v.url || '')}" required>`)}</label>
        <div class="rs-more-body"${more ? '' : ' hidden'} data-rs-turnin-more>
          <div class="rs-two"><label>What did the work<select name="harness">${HARNESSES.map(([k, l]) => `<option value="${k}"${(v.harness || taken?.value?.setup?.harness || setup?.harness) === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <label>Model<input name="model" list="rsModels" value="${esc(v.model || taken?.value?.setup?.models?.[0] || setup?.models?.[0] || '')}" placeholder="claude-opus-5-5"></label></div>
          <label>Session link <small>(optional)</small><input name="sessionUrl" type="url" value="${esc(v.sessionUrl || '')}"></label>
          <label>A note <small>(optional)</small><input name="note" maxlength="300" value="${esc(v.note || '')}"></label>
        </div>
        <div class="rs-row"><button class="rs-btn rs-primary" type="submit">Turn it in</button>${more ? '' : `<button class="rs-link" type="button" data-rs-act="turnin-more">${ico('plus')}Add a note or details</button>`}${showWays}</div>
      </form>`}
    </section>`;
  }

  // The ask in full. A long one starts folded to its first few lines, with its size beside the
  // button that unfolds it: the whole text stays on the page, for screen readers and find-in-page.
  function askBody(sq, uri){
    const spec = `<div class="rs-spec">${sq.spec ? renderMarkdown(sq.spec) : '<p class="rs-muted">No details beyond the title.</p>'}${safeHttp(sq.specUrl) ? `<p><a href="${esc(safeHttp(sq.specUrl))}" target="_blank" rel="noopener nofollow">The longer spec</a></p>` : ''}</div>`;
    const size = askSizeText(sq.spec);
    if (!size) return spec;
    const open = S.open.ask === uri;
    return `<div class="rs-clamp" id="rsAskBody"${open ? '' : ' data-rs-folded'}>${spec}</div>
      <div class="rs-row rs-clamp-row"><button class="rs-btn rs-quiet rs-sm" type="button" data-rs-act="ask-fold" aria-expanded="${open}" aria-controls="rsAskBody">${open ? 'Show less' : 'Show more'}</button><small class="rs-muted">${esc(size)}</small></div>`;
  }
  function renderSeed(){
    if (S.seedErr) {
      title('Nothing here');
      const g = S.seedErr.group, connect = g && !S.source.canPrivate && host.connectGroups ? `<button class="rs-btn rs-quiet" type="button" data-rs-act="connect-groups">${signedIn() ? 'Connect your groups' : 'Sign in with your groups'}</button>` : '';
      return nothingHere(plain(S.seedErr), S.seedErr.who ? a('profile/' + S.seedErr.who, 'See who asked', 'rs-btn rs-quiet') : g ? connect + a('group/' + g, 'See the group', 'rs-btn rs-quiet') : '');
    }
    const it = S.seed;
    if (!it) return newHere() + back() + seedSk();
    const sq = it.value || {}, p = it.author || {}, mine = it.repo === viewer(), taken = myTake(it), d = describeSubject(sq.subject);
    const page = pageOf(it), open = isOpen(it), issue = it.issue, st = stand(it), forge = FORGE_NAMES[d?.forge] || 'the forge';
    // Hidden by Rainshare (../core/moderation.js): only whoever asked, and @rainshare.dev, see what it says.
    const hid = it.hidden || null;
    if (hid && !mine && !moderating()) { title('Hidden'); return nothingHere(`Rainshare has hidden this ${esc(nounOf(sq))}, so it isn’t shown here. ${esc(reasonLine(hid))}.`); }
    const hidWhat = hid && isAccount(hid.subject) ? (mine ? 'everything you post here' : 'everything this account posts') : `this ${nounOf(sq)}`;
    title(sq.title);
    const f = FEATURES.fit && !mine && open && signedIn() && !taken ? fit(it, me()) : null;
    // An idea has nowhere to live yet. Whose it'll be is said plainly, and whoever picks it up
    // is a click from the page that makes a repo, on whichever forge they use.
    const pulls = d && !it.example ? safeHttp(placesFor(sq.subject).pulls) : null;
    const startOn = `<span class="rs-row rs-where-links"><span class="rs-muted">Start a repo on</span>${newRepoPlaces({ title: sq.title, about: askExcerpt(sq.spec) }).map(pl => `<a class="rs-link" href="${esc(pl.href)}" target="_blank" rel="noopener">${esc(pl.name)}</a>`).join('')}</span>`;
    const where = !d ? `${sq.owner === 'helper' ? `No repo yet. Whoever builds it keeps it${mine ? '' : ', in a repo of their own'}.`
        : sq.owner === 'requester' ? `No repo yet. ${mine ? 'You’d' : esc(firstName(p)) + ' would'} like one started${mine ? '' : ' for them'}: ${mine ? 'a helper will ask where it should live' : 'ask where it should live'}.`
          : 'No repo yet. A helper can start one, or suggest where it should live.'}${open ? startOn : ''}`
      : `${esc(whereText(sq))}${issue?.title ? `<br><span class="rs-muted">“${esc(issue.title)}”${issue.state ? `, ${esc(issue.state)}` : ''}</span>` : ''}
        <span class="rs-row rs-where-links">${d.href && !it.example ? `<a class="rs-link" href="${esc(d.href)}" target="_blank" rel="noopener">Open on ${esc(FORGE_NAMES[d.forge] || 'the forge')}</a>` : ''}${pulls ? `<a class="rs-link" href="${esc(pulls)}" target="_blank" rel="noopener">Its pull requests</a>` : ''}</span>`;
    const facts = [
      ['Where', where],
      ['The job', esc(jobAndNotes(sq))],
      ['Models', esc(modelsText(sq, mine ? null : S.mine?.merged))],
      sq.tags?.length ? ['Tagged', esc(join(sq.tags))] : null,
      FEATURES.seedValues && sq.values?.length ? ['Stands for', esc(join(sq.values.map(pretty)))] : null,
      FEATURES.audience || it.space ? ['Who it’s for', esc(audienceLine(sq, { authorName: mine ? 'you' : firstName(p), groupName: it.group?.name })) + (it.space ? '. Only the group’s members can read it.' : '.')] : null
    ].filter(Boolean);
    // Pull requests on the forge that mention this and weren't turned in here. A helper whose
    // agent opened one can turn it in from the list.
    const canClaim = open && !mine && signedIn();
    const linked = st.linked.map(pr => `<li><div><span><a class="rs-link" href="${esc(safeHttp(pr.url) || '')}" target="_blank" rel="noopener nofollow">${ico('link')}${pr.number ? `#${esc(pr.number)} ` : ''}${esc(pr.title || 'A pull request')}</a></span>
      <small>${esc([pr.by && `By @${pr.by}`, { merged: 'Merged', open: 'Open', closed: 'Closed without merging' }[pr.state], 'mentions this, but hasn’t been turned in here'].filter(Boolean).join(' · '))}</small>
      ${canClaim && pr.state !== 'closed' ? `<div class="rs-row"><button class="rs-btn rs-quiet rs-sm" type="button" data-rs-claim="${esc(pr.url)}">It’s mine: turn it in</button></div>` : ''}</div></li>`).join('');
    const setup = mySetup();
    // An agent handed back a pull request for this one (see readHandBack): it goes straight to the turn-in form.
    // ...or a branch it pushed, where the pull request can be opened from here (see readBranchBack).
    const branchBack = S.handKind === 'branch' && !!writableForge(sq.subject);
    const handed = open && !mine && S.handBack === it.uri && (S.handKind !== 'branch' || branchBack);
    let actions = '';
    if (mine) {
      // Whoever asked does what's next in the card at the top (progressBlock). The rest is under ⋯.
    } else if (hid) {
      // Nothing to take on: it's hidden.
    } else if (!signedIn()) {
      actions = `${handed ? `<p class="rs-note">${lifeIco('up')}<span>${branchBack ? 'A branch is ready. Sign in and the pull request will be waiting, written out for you to look over.' : `${st.idea ? 'It’s' : 'A pull request is'} ready to turn in. Sign in and it’ll be waiting in the form.`}</span></p>` : open ? heedNote(it, st) : ''}
        <div class="rs-row">${host.signIn ? `<button class="rs-btn rs-primary" type="button" data-rs-act="signin">${handed ? (branchBack ? 'Sign in to open the pull request' : 'Sign in to turn it in') : 'Sign in to take it on'}</button>` : ''}${shareBtn(it)}</div>`;
    } else if (!open) {
      actions = `<p class="rs-muted">${sq.state === 'sprouted' ? 'It’s done, so there’s nothing left to take on.' : 'It’s closed, so there’s nothing to take on.'}</p>`;
    } else if (!taken && !handed) {
      // Copied without saying you're on it (./send.js): the commands are open, and saying so is a
      // press away, in their place of "Direct my agent", which would only copy it again.
      const copied = S.launch ? `<p class="rs-note">${ico('info')}<span>Nobody’s been told you’re on it. If you start, say so, so nobody does it twice.</span><button class="rs-btn rs-primary rs-sm" type="button" data-rs-act="claim">I’m on it</button></p>${renderLaunch(it)}` : '';
      actions = `${heedNote(it, st)}${copied}<div class="rs-row">${S.launch ? '' : `<button class="rs-btn ${st.clear ? 'rs-primary rs-big' : 'rs-quiet'}" type="button" data-rs-act="take">${ico('drop')}${st.clear ? 'Direct my agent' : 'Direct my agent anyway'}</button>`}${shareBtn(it)}</div>${S.launch ? '' : sendHint(it)}`;
    } else {
      const v = S.drafts.turnIn || {};
      // Once it's turned in, the form steps aside: what's left is the planter's to do.
      const sent = (it.deliveries || []).some(dl => dl.repo === viewer()), form = !sent || handed || S.again === it.uri;
      const dropBtn = taken ? '<button class="rs-link" type="button" data-rs-act="drop">Drop it</button>' : '';
      const justSent = moment(it, 'turnin'), justTook = moment(it, 'take');
      actions = `${sent ? `<p class="rs-note${st.deliveries.some(x => x.mine && x.state !== 'closed') ? ' rs-on' : ''}${justSent ? ` rs-moment-note" style="--rs-since:${justSent.since}ms` : ''}">${justSent ? tickIco() : ico('check')}<span>${esc(st.yours ? st.advice : 'You’ve turned it in.')}</span>${dropBtn}</p>`
        // Your take holds it until the day you gave (../core/takes.js). Once that's passed, it shows as free again, and you can take more time.
        : taken && lapsed(taken, it) ? `<p class="rs-note rs-heed">${ico('info')}<span>${taken.value?.until ? `You said you’d turn it in by ${esc(dayOf(dueOf(taken)))}` : 'It’s been over a week'}, so it shows as free again. Still on it?</span><button class="rs-btn rs-primary rs-sm" type="button" data-rs-act="more-time">${esc(moreLabel())}</button>${dropBtn}</p>${heedNote(it, st)}`
        : taken ? `<p class="rs-note rs-on${justTook ? ` rs-moment-note" style="--rs-since:${justTook.since}ms` : ''}">${justTook ? tickIco() : ico('check')}<span>You’re on it${taken.value?.setup ? ` with ${esc(setupText(taken.value.setup))}` : ''}${taken.value?.until ? `, until ${esc(dayOf(dueOf(taken)))}` : ''}. ${st.idea ? 'When there’s something to show, turn in where it lives.' : 'When the pull request is up, turn it in.'}</span><button class="rs-link" type="button" data-rs-act="more-time">More time</button>${dropBtn}</p>${heedNote(it, st)}`
          : branchBack ? `<p class="rs-note rs-on">${lifeIco('up')}<span>A branch is ready. Look over the pull request below and send it: that opens it on ${esc(forge)}, turns it in, and tells ${esc(firstName(p))} you took this on.</span></p>`
            : `<p class="rs-note rs-on">${lifeIco('up')}<span>${st.idea ? 'It’s' : 'A pull request is'} ready to turn in. Look it over and send it. That also tells ${esc(firstName(p))} you took this on.</span></p>`}
        ${S.launch ? renderLaunch(it) : ''}
        ${!form ? '<div class="rs-row"><button class="rs-link" type="button" data-rs-act="again">Turn in another pull request</button></div>' : turnInBox(it, { v, d, page, st, taken, setup })}`;
    }
    return `${newHere(open && !mine ? `This one is ${firstName(p)}’s.` : '')}${back()}
      <article class="rs-seed">
        <div class="rs-seed-main">
          ${hid ? hiddenNote(hid, { whose: mine ? 'yours' : null, what: hidWhat }) : ''}
          <div class="rs-seed-head">
            <div class="rs-detail-top">${a('profile/' + it.repo, face(p) + `<b>${esc(mine ? 'You' : nameOf(p))}</b>`, 'rs-who')}${hat(it.repo)}<span class="rs-muted">${mine ? '' : ' · ' + (it.space ? ico('lock') : '') + esc(relationText(it, viewer()) || 'open to everyone')} · ${esc(ago(sq.createdAt))}</span>${mine ? ownerMenu(it, { open, d }) : ''}</div>
            <div class="rs-seed-title"><h1 data-rs-vt="title:${esc(it.uri)}">${esc(sq.title)}</h1>
              <p class="rs-muted"><span class="rs-stage-name">${esc(whatItIs(sq).name)}</span> · ${esc(whatItIs(sq).note)}</p></div>
            ${(grew => {
              const pic = plantPic(pictureOf(sq), 128, { live: true, key: it.uri, vt: 'plant:' + it.uri });
              return grew ? rained(pic, grew, { was: stageOf(sq), now: pictureOf(sq), px: 128, key: it.uri }) : pic;
            })(moment(it, 'accept'))}
          </div>
          ${progressBlock(it, { full: true, own: mine ? st : null })}
          <section class="rs-ask-full"><div class="rs-ask-head"><h2>The ask</h2>${hid || signedIn() ? '' : mdBtn(it, 'rs-quiet rs-sm')}</div>
            ${askBody(sq, it.uri)}</section>
          ${f ? fitBox(f) : ''}
          <dl class="rs-facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
          ${open && !hid ? cautionNote(it) : ''}
          ${actions ? `<div class="rs-actions">${actions}</div>` : ''}
          ${linked ? `<h2>Also on ${esc(forge)}</h2><ul class="rs-people rs-deliveries rs-linked">${linked}</ul>` : ''}
          ${talkBox(it)}
        </div>
        <aside class="rs-seed-side">
          ${moderating() && !hid && !it.example && !it.space ? `<div class="rs-panel rs-mod-panel"><h2>${ico('shield')}Moderation</h2>
            <div class="rs-row">${hideBtn(it.uri, 'Hide this ' + nounOf(sq))}${mine ? '' : hideBtn('at://' + it.repo, 'Hide everything from them', 'spam')}</div>
            ${hideForm(it.uri, 'this ' + nounOf(sq))}${hideForm('at://' + it.repo, 'everything from ' + nameOf(p))}</div>` : ''}
          <div class="rs-panel${mine ? ' rs-own-panel' : ''}"><h2>${esc(mine ? 'Your profile' : 'About ' + firstName(p))}</h2>${mine ? '' : tiesList(it.repo, it.ties, p)}${profileCard(it.profile, p, { compact: true })}${a('profile/' + it.repo, mine ? 'See your profile' : 'See their profile', 'rs-link')}</div>
          <p class="rs-hood">${tipLink('The records behind this', `<span class="rs-tip-p">${it.space ? `It’s a record in ${esc(nameOf(p))}’s repo, inside ${esc(it.group?.name || 'the group')}’s Rainshare space, readable only by members.` : `It’s a record in ${esc(nameOf(p))}’s own repo, on their own server. Anyone can read it; apps show it to the people it’s meant for.`}</span><span class="rs-tip-p"><code>${esc(it.uri)}</code></span><span class="rs-tip-p">Each helper’s take and delivery records, and everyone’s comments, live in their own repo, pointing here.</span>`)}</p>
        </aside>
      </article>`;
  }

  /* ---------- your profile ---------- */
  function renderMe(){
    if (!signedIn()) return needSignIn('Sign in to set up your profile.');
    if (!S.mine) return back() + meSk();
    // "Only my groups" exists only where there are groups to share with (GROUPS in ../core/ns.js).
    const priv = !!S.source.canPrivate;
    const p = S.form?.profile || structuredClone(S.mine.merged || {}), hidden = !priv ? [] : S.form?.hidden || (S.mine.merged ? S.mine.hidden : ['budget', 'circumstances']);
    const groups = S.form?.groups ?? null, share = S.form?.share || S.mine.groups.map(g => g.did);
    S.form = { ...S.form, profile: p, hidden, groups, share };
    const setups = p.setups?.length ? p.setups : [{ harness: 'claude-code', models: [] }];
    const fc = p.forecast || {}, raining = !!fc.level && fc.level !== 'dry';
    // An older profile has no plans: what it said with its budget starts them off, and a plan it typed is shown.
    const typedPlans = [...new Set((p.setups || []).map(x => x.plan).filter(Boolean))];
    const bsky = S.mine.bluesky || S.mine.person || {};
    // "Help the right people find you" folds away your situation, values and who you'd help first: only while one of them is on.
    const folded = FEATURES.circumstances || FEATURES.values || FEATURES.priorities;
    const plansNow = plansIn(p).length ? plansIn(p) : { none: ['none'], free: ['free'] }[p.budget] || [];
    // A plan that isn't one of PLANS is written in, under them.
    const otherPlans = plansIn(p).filter(typedPlan);
    const visSel = field => !priv ? '' : `<div class="rs-vis"><select data-rs-vis="${field}" aria-label="Who sees this"><option value="public"${!hidden.includes(field) ? ' selected' : ''}>Everyone sees this</option><option value="private"${hidden.includes(field) ? ' selected' : ''}>Only my groups</option></select></div>`;
    const withBoard = (groups || []).filter(g => g.space);
    return `${back()}
      <div class="rs-me-wrap">
      <form class="rs-form rs-me" data-rs-form="me">
        <div class="rs-hrow"><h1>Your profile</h1>${tip('What people see about you. All of it is optional, and it’s saved in your own account.', 'About your profile')}</div>
        <fieldset><legend>You ${tip('Your name, picture and bio come from your Bluesky profile. Fill these in only if you’d like Rainshare to show something different.')}</legend>
          <label>Name <small>(optional)</small><input name="displayName" maxlength="64" autocomplete="off" placeholder="${esc(bsky.displayName || (bsky.handle ? '@' + bsky.handle : 'Your name'))}" value="${esc(p.displayName || '')}"></label>
          <label>About you <small>(optional)</small><textarea name="bio" rows="2" maxlength="300" placeholder="${esc(bsky.description || 'What you’re building, what you’re into')}">${esc(p.bio || '')}</textarea></label>
        </fieldset>
        <fieldset><legend>Your AI plan ${tip('What you pay for to code with AI, if anything. It’s the first thing people see about you, on your profile and beside your asks. Pick as many as you have.')}</legend>
          ${toggles('plans', PLANS, plansNow)}
          <label class="rs-inline">Or another <input name="otherPlan" maxlength="120" autocomplete="off" placeholder="Kimi Code" value="${esc(otherPlans.join(', '))}"></label>
          ${!p.plans?.length && typedPlans.length ? `<p class="rs-muted">You’d written “${esc(typedPlans.join('”, “'))}”. Pick the closest, or write it in.</p>` : ''}
        </fieldset>
        <fieldset><legend>What you run ${tip('So people know what your agent can do, and “Direct my agent” copies the right command.')}</legend>
          <ol class="rs-setups">${setups.map((s, i) => `<li data-setup="${i}">
            <label>Harness<select name="harness">${HARNESSES.map(([k, l]) => `<option value="${k}"${s.harness === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
            <label>Models<input name="models" list="rsModels" value="${esc((s.models || []).join(', '))}" placeholder="claude-opus-5-5"></label>
            <label>Runs<select name="runsOn"><option value="">—</option>${RUNS_ON.map(([k, l]) => `<option value="${k}"${s.runsOn === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
            ${setups.length > 1 ? `<button class="rs-link" type="button" data-rs-remove-setup="${i}">Remove</button>` : ''}</li>`).join('')}</ol>
          ${setups.length < 6 ? `<button class="rs-link" type="button" data-rs-act="add-setup">${ico('plus')}Add another setup</button>` : ''}
        </fieldset>
        ${!FEATURES.forecast ? '' : `<fieldset><legend>Your forecast ${tip('How much your agent has to spare right now, so people know when to ask.')}</legend>
          ${seg('forecast', FORECAST.map(f => [f[0], f[1]]), fc.level || '')}
          <p class="rs-muted">${esc(FORECAST.find(f => f[0] === fc.level)?.[2] || 'Pick one when you have rain to spare.')}</p>
          ${raining ? `<div class="rs-two"><label>Until <small>(often when your plan resets)</small><input name="until" type="date" value="${esc(fc.until ? fc.until.slice(0, 10) : '')}"></label>
          <label>With <small>(models)</small><input name="fcModels" list="rsModels" value="${esc((fc.models || []).join(', '))}"></label></div>
          <label>A note <small>(optional)</small><input name="fcNote" maxlength="300" value="${esc(fc.note || '')}" placeholder="Send me your gnarly ones"></label>` : ''}
        </fieldset>`}
        ${folded ? `
        ${S.open['me-more'] ? '' : `<button class="rs-link" type="button" data-rs-act="me-more">${ico('plus')}Help the right people find you</button>`}
          <div class="rs-more-body"${S.open['me-more'] ? '' : ' hidden'} data-rs-me-more>
            <div class="rs-hrow"><h2>Help the right people find you</h2>${tip(`${FEATURES.priorities ? 'Some helpers look first for students, people without big AI plans, or projects they care about.' : 'So whoever looks at your asks knows who they’d be helping.'} ${priv ? 'Anything marked “only my groups” goes only into your groups’ private spaces.' : 'Everyone can see what you share here.'}`)}</div>
            ${FEATURES.circumstances ? `<fieldset><legend>About your situation <small>(optional)</small></legend>
              ${toggles('circumstances', CIRCUMSTANCES, p.circumstances)}
              ${visSel('circumstances')}
            </fieldset>` : ''}
            ${FEATURES.values ? `<fieldset><legend>What you care about</legend>
              ${toggles('values', [...new Set([...VALUES, ...(p.values || [])])].map(v => [v, v]), p.values)}
              <label>Add your own <small>(comma separated)</small><input name="moreValues" placeholder="birding, zines"></label>
            </fieldset>` : ''}
            ${FEATURES.priorities ? `<fieldset><legend>Who you’d like to help first ${tip('When you have rain to spare, these rise to the top of your board.')}</legend>
              ${toggles('priorities', PRIORITIES, p.priorities)}
            </fieldset>` : ''}
            <label>Work you’re happy to take on <small>(comma separated)</small><input name="offering" value="${esc((p.offering || []).join(', '))}" placeholder="rust, css, docs, testing"></label>
          </div>
        ` : `<label>Work you’re happy to take on <small>(comma separated)</small><input name="offering" value="${esc((p.offering || []).join(', '))}" placeholder="rust, css, docs, testing"></label>`}
        ${priv ? `<fieldset><legend>Your groups</legend>
          ${groups === null ? '<p class="rs-muted">Finding your groups…</p>' : withBoard.length ? `<p class="rs-muted">Your full profile, including anything marked “only my groups”, goes into these groups’ private Rainshare spaces.</p>
            <div class="rs-toggles" data-rs-toggles="share">${withBoard.map(g => `<button type="button" data-v="${esc(g.did)}" aria-pressed="${share.includes(g.did)}">${ico('lock')}${esc(g.name)}</button>`).join('')}</div>`
            : '<p class="rs-muted">None of your groups has Rainshare yet, so anything marked “only my groups” stays unshared for now.</p>'}
        </fieldset>` : ''}
        <div class="rs-row rs-sticky"><button class="rs-btn rs-primary" type="submit">Save my profile</button>${S.source.demo && S.source.reset ? '<button class="rs-link" type="button" data-rs-act="reset-demo">Start the example over</button>' : ''}</div>
        <p class="rs-err" hidden></p>
      </form>
      <aside class="rs-me-side">
        ${S.source.gardenOf ? `<section class="rs-mygarden"><h2>What you’ve helped with</h2>${gardenBlock(S.garden, 'You', { buds: S.buds, fresh: S.fresh })}</section>` : ''}
        ${a('profile/' + viewer(), 'See your profile as others do', 'rs-link')}
        ${a('settings', `${ico('settings')}Your settings`, 'rs-link')}
      </aside>
      </div>`;
  }
  /* ---------- your settings ---------- */
  // A page of their own, apart from your profile: they aren't about you, so they're saved on
  // their own (dev.rainshare.preferences), and nobody else sees them on Rainshare.
  function renderSettings(){
    if (!signedIn()) return needSignIn('Sign in to change your settings.');
    if (!S.mine) return back() + settingsSk();
    return `${back()}
      <div class="rs-settings">
        <div class="rs-hrow"><h1>Settings</h1>${tip('How Rainshare works for you. They’re saved in your own account, apart from your profile.', 'About your settings')}</div>
        ${sendSettings()}
        ${messageSettings()}
        ${groupSettings()}
        <p class="rs-muted">What people see about you is on ${a('me', 'your profile', 'rs-link')}.</p>
      </div>`;
  }
  // Your groups (Atmosphere Groups) and their members-only boards: which you're in, how each
  // board stands, and the way to connect them if this sign-in doesn't reach them.
  function groupSettings(){
    if (!S.source?.canPrivate) return host.connectGroups ? `<section class="rs-panel"><div class="rs-hrow"><h2>Your groups</h2></div>
        <p class="rs-muted">A group on the Atmosphere can have a Rainshare board of its own, that only its members can read. Your sign-in doesn’t reach your groups yet. Connect them to see their boards and ask their members for help.</p>
        <div class="rs-row"><button class="rs-btn rs-quiet" type="button" data-rs-act="connect-groups">Connect your groups</button></div></section>` : '';
    const gs = S.myGroups, how = g => { const b = S.source.boardOf(g.did); return !g.space || b?.status === 'missing' ? 'No Rainshare board yet' : b?.status === 'closed' ? b.why : 'Its board is open to you'; };
    return `<section class="rs-panel"><div class="rs-hrow"><h2>Your groups</h2>${tip('Groups whose boards Rainshare can read for you. What you post on one is kept in your own account, and only that group’s members can read it.')}</div>
        ${gs === undefined || gs === 'loading' ? '<p class="rs-muted">Finding your groups…</p>' : !gs?.length ? '<p class="rs-muted">You’re not in any groups, or your group host didn’t say.</p>'
          : `<ul class="rs-plain">${gs.map(g => `<li>${a('group/' + encodeURIComponent(g.handle || g.did), esc(g.name), 'rs-link')} <span class="rs-muted">· ${esc(how(g))}</span></li>`).join('')}</ul>`}
      </section>`;
  }
  async function loadMyGroups(){
    if (!S.source?.canPrivate || (S.myGroups && S.myGroups !== 'loading')) return;
    S.myGroups = 'loading';
    const gs = await S.source.groups().catch(() => null);
    S.myGroups = gs || [];
    if (S.view === 'settings') render();
  }
  // Your settings for "Direct my agent" (./send.js).
  function sendSettings(){
    const p = { route: 'brief', claim: true, days: TAKE_DAYS_DEFAULT, askEachTime: true, ...(S.prefs?.send || {}) };
    if (!S.prefs?.send?.route) p.route = { 'claude-code': 'claude', codex: 'codex' }[mySetup()?.harness] || 'brief';
    return `<section class="rs-panel rs-mysend"><div class="rs-hrow"><h2>When you direct your agent</h2>${tip('What “Direct my agent” starts with. Where a way doesn’t suit an ask (the cloud and the Claude app need a GitHub repo, say), copying the prompt is used instead. On a phone, there’s no terminal for a command, so it starts on the Claude app or the prompt.')}</div>
      <form class="rs-prefs" data-rs-form="prefs">
        <label>Send it as<select name="route">${ROUTES.map(([k, l]) => `<option value="${k}"${p.route === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="rs-check"><input type="checkbox" name="claim"${p.claim ? ' checked' : ''}> Say I’m on it</label>
        <label>Turned in within<select name="days">${dayChoices(p.days).map(([d, l]) => `<option value="${d}"${p.days === d ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="rs-check"><input type="checkbox" name="ask"${p.askEachTime ? ' checked' : ''}> Ask me each time</label>
        <label><span>Your GitHub username <small>(if you’d like)</small></span><input name="github" value="${esc(myGithub() || '')}" maxlength="60" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="octocat"></label>
        <p class="rs-muted">The Claude app can only push to a repository you can write to, so with this it opens your fork of an ask’s repository. Rainshare also spots the pull requests you open, so you can turn them in without pasting a link. Like the rest of your settings, anyone can read it.</p>
        ${S.prefsLocal ? `<p class="rs-muted">${ico('lock')} Saved in this browser only, because your sign-in is from before Rainshare had settings. Sign out and in again to keep them in your account.</p>` : ''}
        <button class="rs-btn rs-quiet rs-sm" type="submit">Save</button>
      </form>
    </section>`;
  }
  // The direct messages you'd like from @rainshare.dev (../announcer/src/messages.js). It reads your
  // settings from your account, so a copy kept only in this browser doesn't reach it. Saving
  // with either ticked follows @rainshare.dev for you, which Bluesky needs for them to arrive.
  // Under new asks, which ones it counts: projects, ideas (off to begin with), and who from, by
  // the board's "Who asked". They stay there with new asks unticked, only fainter.
  function messageSettings(){
    const n = messagesOf(S.prefs?.notify), on = anyMessages(n), f = S.follows, can = canFollow();
    const box = (k, l, more = '') => `<label class="rs-check"><input type="checkbox" name="${k}"${n[k] ? ' checked' : ''}> <span>${esc(l)}${more ? ` <small>${esc(more)}</small>` : ''}</span></label>`;
    const which = `<fieldset class="rs-asks"><legend>Which new asks</legend>
        ${ASK_KINDS.map(([k, l, more]) => box(k, l, more)).join('')}
        <label>From<select name="from">${ASKS_FROM.map(([k, l]) => `<option value="${k}"${n.from === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <p class="rs-muted">A follow on Bluesky or Tangled counts, as in the board’s “Who asked”. To count only people you know, @${esc(HANDLE)} looks at who you follow, who follows you and your Tangled vouches, which are all public.</p>
      </fieldset>`;
    const onBluesky = `<a class="rs-link" href="https://bsky.app/profile/${esc(HANDLE)}" target="_blank" rel="noopener">follow @${esc(HANDLE)}</a>`;
    // How they reach you: you follow the account, or ticking follows it for you, or you're to follow it on Bluesky.
    const reach = f === true ? `<p class="rs-note rs-on">${ico('check')}<span>You follow @${esc(HANDLE)}, so its messages can reach you.</span></p>`
      : on && f === false ? `<p class="rs-note rs-heed">${ico('info')}<span>You don’t follow @${esc(HANDLE)}, so Bluesky may not let its messages through.${can ? '' : ` To get them, ${onBluesky} on Bluesky, or sign out and in again to let Rainshare follow it for you.`}</span>${can ? `<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-act="follow-us">Follow @${esc(HANDLE)}</button>` : ''}</p>`
      : can ? `<p class="rs-muted">Bluesky only lets accounts you follow message you, unless you’ve changed that, so ticking either follows @${esc(HANDLE)} for you.</p>`
      : `<p class="rs-muted">Bluesky only lets accounts you follow message you, unless you’ve changed that, so ${onBluesky}.</p>`;
    return `<section class="rs-panel rs-mynotify"><div class="rs-hrow"><h2>Messages from @${esc(HANDLE)}</h2>${tip('Rainshare’s Bluesky account can send you a direct message when there’s news: updates within a minute or two, and new asks once a day. Your settings are saved in your account, where anyone can read them.')}</div>
      <form class="rs-prefs" data-rs-form="notify">
        ${NOTIFY.map(([k, l]) => box(k, l) + (k === 'newAsks' ? which : '')).join('')}
        ${reach}
        <p class="rs-muted">To stop them, untick these, or reply STOP to any message. Unticking them doesn’t unfollow @${esc(HANDLE)}.</p>
        ${S.prefsLocal ? `<p class="rs-muted">${ico('lock')} These can’t reach @${esc(HANDLE)} yet: your sign-in is from before Rainshare had settings, so they’re kept in this browser only. Sign out and in again to send them.</p>` : ''}
        <button class="rs-btn rs-quiet rs-sm" type="submit">Save</button>
      </form>
    </section>`;
  }
  async function submitNotify(form){
    const fd = new FormData(form), btn = form.querySelector('[type=submit]');
    const notify = { ...Object.fromEntries([...NOTIFY, ...ASK_KINDS].map(([k]) => [k, !!fd.get(k)])), from: String(fd.get('from') || 'anyone') };
    // (New asks of neither kind would be none, which unticking new asks already says.)
    if (notify.newAsks && !notify.projects && !notify.ideas) { toast('Tick projects, ideas or both, or untick new asks.'); form.elements.projects?.focus(); return; }
    btn.disabled = true;
    const r = await messagesOn(notify);
    toast(heardText(r));
    rerender();
  }
  async function submitPrefs(form){
    const fd = new FormData(form), btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    // (A GitHub username that can't be one isn't saved: the field says so, and keeps what was typed.)
    const typed = String(fd.get('github') || '').trim(), github = typed ? githubLogin(typed) : '';
    if (github === null) { btn.disabled = false; toast('That isn’t a GitHub username: letters, numbers and hyphens, up to 39.'); form.elements.github?.focus(); return; }
    const r = await savePrefs({ send: { route: String(fd.get('route') || 'brief'), claim: !!fd.get('claim'), days: +fd.get('days') || TAKE_DAYS_DEFAULT, askEachTime: !!fd.get('ask') }, github });
    toast(r === 'saved' ? 'Saved' : 'Saved in this browser');
    rerender();
  }
  // Read the profile form back into S.form.profile (selects, inputs and toggles).
  function readMe(form){
    const p = S.form.profile, fd = new FormData(form), shows = sel => !!form.querySelector(sel);
    const on = name => [...form.querySelectorAll(`[data-rs-toggles="${name}"] [aria-pressed="true"]`)].map(b => b.dataset.v);
    p.bio = fd.get('bio');
    p.displayName = fd.get('displayName') ?? p.displayName;
    // The plans picked, and any written in (more than one with commas between).
    if (shows('[data-rs-toggles="plans"]')) p.plans = [...on('plans'), ...String(fd.get('otherPlan') || '').split(',').map(s => s.trim()).filter(Boolean)];
    // A plan typed into a setup before there were plans to pick stays in the record.
    const before = p.setups || [];
    p.setups = [...form.querySelectorAll('[data-setup]')].map((li, i) => ({
      harness: li.querySelector('[name=harness]').value, models: li.querySelector('[name=models]').value.split(',').map(s => s.trim()).filter(Boolean),
      plan: li.querySelector('[name=plan]')?.value ?? before[i]?.plan, runsOn: li.querySelector('[name=runsOn]').value || undefined
    }));
    if (shows('[data-rs-seg="forecast"]')) readForecast(form, p, fd);
    if (shows('[data-rs-seg="budget"]')) p.budget = form.querySelector('[data-rs-seg="budget"] [aria-pressed="true"]')?.dataset.v || undefined;
    if (shows('[data-rs-toggles="circumstances"]')) p.circumstances = on('circumstances');
    if (shows('[data-rs-toggles="values"]')) p.values = [...on('values'), ...String(fd.get('moreValues') || '').split(',').map(s => s.trim()).filter(Boolean)];
    if (shows('[data-rs-toggles="priorities"]')) p.priorities = on('priorities');
    p.offering = String(fd.get('offering') || '').split(',').map(s => s.trim()).filter(Boolean);
    S.form.hidden = [...form.querySelectorAll('[data-rs-vis]')].filter(s => s.value === 'private').map(s => s.dataset.rsVis);
    if (form.querySelector('[data-rs-toggles="share"]')) S.form.share = on('share');
  }
  function readForecast(form, p, fd){
    const level = form.querySelector('[data-rs-seg="forecast"] [aria-pressed="true"]')?.dataset.v;
    // Until, with and the note show only once it's raining; off screen, they keep what they had.
    const was = p.forecast || {}, shown = !!form.querySelector('[name="fcModels"]');
    p.forecast = level ? !shown ? { ...was, level } : { level, until: fd.get('until') ? new Date(fd.get('until') + 'T23:59:00').toISOString() : undefined, models: String(fd.get('fcModels') || '').split(',').map(s => s.trim()).filter(Boolean), note: fd.get('fcNote') } : undefined;
  }

  /* ---------- what someone's been doing (../core/activity.js) ---------- */
  // Ask by ask, newest first: the most recent few at the top of their page, more on asking, and
  // narrowed to one kind once there's enough of it to want that.
  const ACT_FIRST = 5, ACT_MORE = 10;
  const timesSaid = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`;
  const dayTag = iso => shortDay(iso) ? ` <time datetime="${esc(iso)}">${esc(shortDay(iso))}</time>` : '';
  function activityBlock(o, p){
    if (!S.source.activityOf) return '';
    const self = o.did === viewer(), first = firstName(p);
    const head = `<div class="rs-hrow"><h2>${self ? 'What you’ve been doing' : `What ${esc(first)}’s been doing`}</h2>${tip(`Read from the records in ${self ? 'your' : 'their'} own account: asks, what ${self ? 'you' : 'they'} took on and turned in, comments on Rainshare, and vouches given on Tangled. Comments on a Tangled or knotless issue are kept with the issue, so they aren’t here, and nor are asks that aren’t shared with you.`, 'About this list')}</div>`;
    if (!o.activity) return head + activitySk();
    const counts = activityCounts(o.activity), st = S.open.act || { filter: 'all', n: ACT_FIRST }, filter = counts[st.filter] ? st.filter : 'all';
    const list = o.activity.filter(x => x.tags.has(filter)), shown = list.slice(0, st.n);
    // A pull request of theirs that was merged on an ask still waiting to be accepted (a bud) says so in its row.
    const buds = new Map((o.buds || []).map(b => [b.uri, b]));
    // (Narrowing it only helps once it's been opened out, and there's a good deal of it.)
    const chips = st.n > ACT_FIRST && counts.all > ACT_MORE ? `<div class="rs-from rs-act-filter" role="group" aria-label="Which to show">${ACTIVITY_KINDS.filter(([k]) => k === 'all' || counts[k]).map(([k, l]) => `<button type="button" data-rs-actf="${k}" aria-pressed="${filter === k}">${esc(l)}<span class="rs-from-n">${counts[k]}</span></button>`).join('')}</div>` : '';
    const body = !o.activity.length ? `<p class="rs-muted">${o.activityErr ? 'It couldn’t be read just now.' : self ? 'Nothing yet. What you ask for, take on and comment on shows up here.' : `Nothing from ${esc(first)} that you can see yet.`}</p>`
      : `<ol class="rs-activity">${shown.map(x => storyLi(x, { bud: x.seed && buds.get(x.seed.uri) })).join('')}</ol>${list.length > shown.length ? `<div class="rs-row"><button class="rs-link" type="button" data-rs-act="act-more">Show more</button></div>` : ''}`;
    return `${head}<section class="rs-panel rs-act-box" aria-label="${esc(self ? 'What you’ve been doing' : `What ${first}’s been doing`)}">${chips}${body}</section>`;
  }
  function storyLi(s, { bud } = {}){
    if (s.kind === 'vouched') {
      const q = s.person || {}, who = q.did === viewer() ? 'you' : nameOf(q);
      return `<li class="rs-act"><span class="rs-act-pic rs-act-face" aria-hidden="true">${face(q)}</span><div class="rs-act-body">
        <p class="rs-act-head">Vouched for ${a('profile/' + q.did, esc(who), 'rs-act-title')} on Tangled</p>
        <ol class="rs-act-steps"><li>${s.reason ? `“${esc(s.reason)}”` : 'Vouched'}${dayTag(s.at)}</li></ol></div></li>`;
    }
    const sq = s.seed, v = sq.value || {}, yours = sq.repo === viewer();
    const whose = yours ? 'your' : `${firstName(sq.author)}’s`, them = yours ? 'you' : firstName(sq.author);
    const title = a(pathOf(sq), `“${esc(v.title)}”`, 'rs-act-title');
    const head = { asked: `Asked for help with ${title}`, helped: `Helped ${esc(them)} with ${title}`, 'turned-in': `Turned in work on ${esc(whose)} ${title}`, took: `Took on ${esc(whose)} ${title}`, talked: `Commented on ${esc(whose)} ${title}` }[s.kind];
    const steps = s.steps.map(st => {
      const turned = st.idea ? 'Turned in what was built' : 'Turned in a pull request', link = !S.source?.demo && safeHttp(st.link);
      const text = {
        asked: 'Asked',
        took: 'Took it on',
        'turned-in': link ? `<a class="rs-link" href="${esc(link)}" target="_blank" rel="noopener nofollow">${turned}${ico('out')}</a>` : turned,
        accepted: `${esc(st.by === viewer() ? 'You' : firstName(sq.author))} accepted it`,
        done: st.people?.length ? `Marked it done, with ${esc(join(st.people.map(q => q.did === viewer() ? 'your' : firstName(q) + '’s')))} work` : 'Marked it done',
        closed: 'Closed it'
      }[st.what];
      return text ? `<li${st.what === 'accepted' || st.what === 'done' ? ' class="rs-ok"' : ''}>${text}${dayTag(st.at)}</li>` : '';
    });
    if (bud && s.kind !== 'helped') steps.push(`<li>Merged, waiting on ${esc(them)} to accept it</li>`);
    if (s.comments) steps.push(`<li>${s.kind === 'talked' ? `${timesSaid(s.comments)[0].toUpperCase()}${timesSaid(s.comments).slice(1)}${dayTag(s.at)}` : `Commented ${timesSaid(s.comments)}`}</li>`);
    // What whoever asked said when they accepted it: under the help it was for, or under their own ask.
    const t = (s.kind === 'helped' || (s.kind === 'asked' && v.state === 'sprouted')) && typeof v.thanks === 'string' ? v.thanks.trim() : '';
    const thanks = t ? `<p class="rs-thanks"><b>${yours ? 'You' : esc(firstName(sq.author))}</b> said: “${esc(t)}”</p>` : '';
    return `<li class="rs-act">${plantPic(s.picture, 40, { key: sq.uri, cls: 'rs-act-pic' })}<div class="rs-act-body"><p class="rs-act-head">${head}</p><ol class="rs-act-steps">${steps.join('')}</ol>${thanks}</div></li>`;
  }

  /* ---------- someone's profile ---------- */
  async function loadPerson(sub){
    S.other = null;
    const who = decode(sub.slice('profile/'.length));
    try {
      const did = who.startsWith('did:') ? who : await resolveHandle(who);
      S.other = await S.source.profileOf(did);
      S.other.did = did;
      // A vouch that was being written when you went off to connect Tangled is waiting where you left it.
      const kept = takeKept(); if (kept?.vouching?.did === did) S.vouching = kept.vouching;
      const person = S.other, redraw = () => { if (S.other === person && S.view === 'person') rerender(); };
      S.open.act = { filter: 'all', n: ACT_FIRST };
      // Opening your own garden is seeing what grew in it: it's marked "New" there, and the board stops saying so.
      S.source.gardenOf?.(did).then(g => { person.garden = g; if (did === viewer()) { S.garden = g; noticeGrowth(g); grewSeen(); } redraw(); }, () => { person.garden = []; redraw(); });
      S.source.buddingOf?.(did).then(b => { person.buds = b; redraw(); }, () => { person.buds = []; });
      S.source.activityOf?.(did).then(x => { person.activity = x; redraw(); }, e => { console.warn('rainshare activity', e); person.activity = []; person.activityErr = true; redraw(); });
    } catch (e) {
      // A handle that picked up a full stop or a capital on the way here is looked up again without it.
      const meant = reroute(sub);
      if (meant && meant !== sub && known(meant) && S.sub === sub) return go(meant, { replace: true });
      S.other = { error: e };
    }
    if (S.view === 'person') render();
    loadBoard();
  }
  function renderPerson(){
    const o = S.other;
    if (!o) return newHere() + back() + personSk();
    if (o.error) title('Nothing here');
    if (o.error) return nothingHere('We couldn’t find that person. The link may have been cut short, or their handle has changed.');
    const p = o.person || {}, theirs = (S.board?.items || []).filter(it => it.repo === o.did);
    title(nameOf(p));
    // Hidden by Rainshare: an account, everything it writes; or just its Rainshare name and bio.
    const mod = o.moderated, self = o.did === viewer(), whole = !!mod && isAccount(mod.subject);
    const hidWhat = !mod ? '' : whole ? (self ? 'everything you post here' : 'everything this account posts here') : (self ? 'your Rainshare name and bio' : 'this account’s Rainshare name and bio');
    if (whole && !self && !moderating()) return `${back()}<section class="rs-person"><header>${face(p, 'lg')}<div><h1>${esc(nameOf(p))}</h1></div></header>${hiddenNote(mod, { what: hidWhat })}</section>`;
    const modPanel = moderating() && !mod && !self ? `<div class="rs-panel rs-mod-panel"><h2>${ico('shield')}Moderation</h2>
      <div class="rs-row">${hideBtn('at://' + o.did, 'Hide everything from them', 'spam')}${o.public ? hideBtn(`at://${o.did}/${PROFILE}/self`, 'Hide their Rainshare name and bio', 'abuse') : ''}</div>
      ${hideForm('at://' + o.did, 'everything from ' + nameOf(p))}${hideForm(`at://${o.did}/${PROFILE}/self`, 'their Rainshare name and bio')}</div>` : '';
    return `${newHere()}${back()}
      <section class="rs-person">
        <header>${face(p, 'lg')}<div><h1>${esc(nameOf(p))}${hat(o.did)}</h1>${p.handle ? `<a class="rs-link" href="https://bsky.app/profile/${esc(p.handle)}" target="_blank" rel="noopener">@${esc(p.handle)}</a>` : ''}</div>${o.did === viewer() ? a('me', 'Edit', 'rs-btn rs-quiet rs-sm') : ''}</header>
        ${mod && (self || moderating()) ? hiddenNote(mod, { whose: self ? 'yours' : null, what: hidWhat }) : ''}
        ${modPanel}
        <div class="rs-panel">${profileCard(o.merged, p)}${o.groups?.length && o.did !== viewer() ? `<p class="rs-muted">${ico('lock')} Some of this is shared only with ${esc(o.groups.map(g => g.name).join(' and '))}.</p>` : ''}</div>
        ${activityBlock(o, p)}
        ${S.source.gardenOf ? `<h2>${o.did === viewer() ? 'Your garden' : `${esc(firstName(p))}’s garden`}</h2>${gardenBlock(o.garden, o.did === viewer() ? 'You' : firstName(p), { buds: o.buds, fresh: o.did === viewer() ? S.fresh : null })}` : ''}
        ${signedIn() && o.did !== viewer() ? `<h2>You and ${esc(firstName(p))}</h2><div class="rs-panel">${tiesList(o.did, o.ties, p, { vouch: false })}</div>` : ''}
        ${vouchBlock(o.did, p)}
        <h2>${o.did === viewer() ? 'Your ideas and projects' : `${esc(firstName(p))}’s ideas and projects`}</h2>
        ${!S.board ? listSk(2, 'theirs') : theirs.length ? `<ul class="rs-list">${theirs.map(it => card(it, { nav: true })).join('')}</ul>` : '<p class="rs-muted">None that you can see.</p>'}
      </section>`;
  }

  /* ---------- agents: the CLI and MCP server ---------- */
  function renderAgents(){
    const copyBtn = text => `<button class="rs-btn rs-quiet rs-sm" type="button" data-rs-copy-text="${esc(text)}">${ico('copy')}Copy</button>`;
    const block = cmd => `<div class="rs-cmd"><pre><code>${esc(cmd)}</code></pre>${copyBtn(cmd)}</div>`;
    const say = text => `<div class="rs-cmd rs-say"><p>“${esc(text)}”</p>${copyBtn(text)}</div>`;
    const json = JSON.stringify({ mcpServers: { rainshare: { command: 'node', args: [CLI_HOME.replace('~', '/Users/you'), 'mcp'], env: { RAINSHARE_HANDLE: 'you.bsky.social', RAINSHARE_APP_PASSWORD: 'xxxx-xxxx-xxxx-xxxx' } } } }, null, 2);
    title('CLI and MCP');
    // A host with its own tabs (rainshare.dev) doesn't need a way back to the board.
    return `${host.brand === 'rainshare' ? '' : back()}
      <div class="rs-agents">
        <header class="rs-agents-head">
          <h1>The CLI and MCP server</h1>
          <p>You don’t need anything here to help someone. Press “Direct my agent” on an ask, and paste what it copies into your agent: their ask in their own words, inside a few safety rules from Rainshare. This page is for one optional file that lets your agent show you what’s open, take on the ask you pick and turn it in.</p>
        </header>
        <section class="rs-panel" aria-labelledby="rsQuick">
          <h2 id="rsQuick">${ico('copy')}With nothing set up</h2>
          <ol class="rs-steps">
            <li><h3>Press Direct my agent ${tip('It asks how to hand it over (a command for Claude Code or Codex, or the prompt for any agent) and whether to say you’re on it yet. It can remember your answers and stop asking: see your profile.')}</h3><p class="rs-muted">Pick how to send it, and whether to tell whoever asked that you’re on it, and for how long.</p></li>
            <li><h3>Paste it</h3><p class="rs-muted">In a terminal, or into any agent that can reach the repo.</p></li>
            <li><h3>Open the link it hands back ${tip(`<span class="rs-tip-p">On GitHub the agent opens the pull request itself. On knotless it can too, if the knotless CLI or its MCP server is set up.</span><span class="rs-tip-p">On Tangled the agent pushes a branch, and Rainshare opens the pull request as you: the agent does that itself if Rainshare’s CLI or MCP server is signed in beside it. Otherwise the link it hands back carries the branch, with the pull request written out for you to look over.</span>`, 'How the pull request gets opened')}</h3><p class="rs-muted">It turns the work in. Whoever asked marks it done once it’s merged.</p></li>
          </ol>
        </section>
        <h2 class="rs-agents-or">Or let your agent do the Rainshare side too</h2>
        <section class="rs-panel" aria-labelledby="rsSetup">
          <h2 id="rsSetup">Set up, once</h2>
          <p class="rs-muted">One file, both a CLI and an MCP server. It needs Node 18 or later.</p>
          <ol class="rs-steps">
            <li><h3>Get the file</h3>${block(INSTALL)}</li>
            <li><h3>Sign in with an app password ${tip('Make one in Bluesky under Settings, Privacy and security, App passwords (or wherever your server offers them). It’s kept in <code>~/.config/rainshare</code>, and you can revoke it any time.', 'About app passwords')}</h3>${block(`node ${CLI_HOME} login you.bsky.social`)}</li>
          </ol>
        </section>
        <div class="rs-agents-ways">
          <section class="rs-panel" aria-labelledby="rsWayCli">
            <h2 id="rsWayCli">${ico('term')}From a terminal</h2>
            <ol class="rs-steps">
              <li><h3>See what needs help</h3>${block(`node ${CLI_HOME} board`)}</li>
              <li><h3>See where one stands ${tip('Who’s on it, what’s been turned in, and what the forge says about its issue and pull requests. No sign-in needed. <code>&lt;link&gt;</code> is its link on Rainshare.')}</h3>${block(`node ${CLI_HOME} check <link>`)}</li>
              <li><h3>Take one on ${tip('Checks first, and stops if someone got there before you. Otherwise it tells whoever asked that you’re on it, clones the repo, starts your agent with the prompt, and offers to turn in the pull request when it’s up.')}</h3>${block(`node ${CLI_HOME} run <link>`)}</li>
              <li><h3>Or turn one in yourself</h3>${block(`node ${CLI_HOME} turn-in <link> --url <pull request>`)}</li>
              <li><h3>On Tangled and knotless, open the pull request too ${tip('From a branch already pushed to the repo or your fork. It opens the pull request as you, and turns it in.')}</h3>${block(`node ${CLI_HOME} open-pr <link> --branch <pushed branch>`)}</li>
            </ol>
            <p class="rs-muted"><code>node ${CLI_HOME} doctor</code> says what’s set up and what’s missing. <code>node ${CLI_HOME} help</code> lists the rest: asking for help yourself${FEATURES.forecast ? ', closing one out, setting your forecast' : ' and closing one out'}.</p>
          </section>
          <section class="rs-panel" aria-labelledby="rsWayMcp">
            <h2 id="rsWayMcp">${ico('sky')}From inside your agent</h2>
            <ol class="rs-steps">
              <li><h3>Add Rainshare to it</h3>${seg('mcp', [['claude', 'Claude Code'], ['other', 'Another MCP client']], S.open.mcp ? 'other' : 'claude')}${block(S.open.mcp ? json : MCP_ADD)}</li>
              <li><h3>Ask it</h3>${say('What on Rainshare needs help that suits my setup?')}${say('Take this one on from Rainshare and turn it in when the PR is up.')}${say('Has anything of mine had a pull request merged? Close out what’s done.')}</li>
            </ol>
          </section>
        </div>
        ${S.source?.canPrivate ? `<p class="rs-note">${ico('lock')}<span>For now the CLI and MCP server reach public ones only. Private, group-only ones are taken on from here, in the app.</span></p>` : ''}
        <section class="rs-panel rs-faq" aria-labelledby="rsAllowed">
          <h2 id="rsAllowed">Is this allowed by my AI plan?</h2>
          <p class="rs-muted"><b>Rainshare isn’t plan sharing, and it isn’t a proxy.</b> You run your own agent, signed in as you, and Rainshare never sees your AI sign-in. No request to a model goes through Rainshare. The other person gets the work: a pull request, or a repo for an idea. Nobody is paid, and you pick each ask yourself. Whether your plan allows helping someone this way is between you and your provider, and we can’t tell you, so read its terms before you help. Some plans are sold for one person’s own use, and a provider can limit or close an account without warning.</p>
          <p class="rs-muted">Your plan’s usage policy covers everything your agent does, whoever asked for it. Take on only what you’d be comfortable asking it to do for yourself.</p>
        </section>
      </div>`;
  }

  /* ---------- the Terms of Service, the Privacy Policy and the community guidelines (../core/legal.js) ---------- */
  function renderLegal(){
    const doc = LEGAL[S.view], other = doc.key === 'terms' ? LEGAL.privacy : LEGAL.terms;
    title(doc.title);
    return `${back()}<article class="rs-panel rs-legal">
      <header class="rs-legal-head"><h1>${esc(doc.title)}</h1><p class="rs-muted">Last changed ${esc(doc.updated)} · ${a(other.key, `Read the ${esc(other.title)}`, 'rs-link')}</p></header>
      <div class="rs-legal-lead">${doc.lead.split(/\n{2,}/).map(p => `<p>${esc(p)}</p>`).join('')}</div>
      <section class="rs-legal-short" aria-labelledby="rsLegalShort"><h2 id="rsLegalShort">In short</h2><ul>${doc.short.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="rs-muted">${doc.key === 'guidelines' ? 'The rest of the page says what each one means.' : 'The full text below is what counts.'}</p></section>
      ${doc.sections.map(([h, md], i) => `<section><h2>${i + 1}. ${esc(h)}</h2><div class="rs-spec">${renderMarkdown(md.trim())}</div></section>`).join('')}
    </article>`;
  }

  /* ---------- what's new: the release notes (../core/releases.js) ---------- */
  // Every note that's out, newest first, for anyone, signed in or not. The bell in the bar lists
  // the last month's and marks the ones you haven't seen; each one there opens its place here.
  const releaseDay = d => new Date(d + 'T00:00:00Z').toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  function renderReleases(){
    title('What’s new');
    const list = releasesBy();
    return `${back()}<article class="rs-panel rs-legal rs-releases">
      <header class="rs-legal-head"><h1>What’s new</h1><p class="rs-muted">What’s changed on Rainshare, newest first.${signedIn() ? ' The bell in the bar says when there’s something new here.' : ''}</p></header>
      ${list.length ? list.map(r => `<section class="rs-release" id="${esc(r.id)}">
        <p class="rs-muted rs-release-day"><time datetime="${esc(r.date)}">${esc(releaseDay(r.date))}</time></p>
        <h2>${esc(r.title)}</h2>
        <p class="rs-legal-lead">${esc(r.summary)}</p>
        ${r.text ? `<div class="rs-spec">${renderMarkdown(r.text.trim())}</div>` : ''}
      </section>`).join('') : '<p class="rs-muted">Nothing yet.</p>'}
    </article>`;
  }

  /* ---------- feedback: Rainshare's own board, on userinput.app (./feedback.js) ---------- */
  const fb = createFeedback({
    root, a, go, href, toast, title, plain, plainText, signedIn, viewer, host,
    source: () => S.source, sub: () => S.sub, opened: k => !!S.open[k],
    render: () => render()
  });
  const renderFeedback = () => (host.brand === 'rainshare' || S.sub !== 'feedback' ? '' : back()) + fb.view(S.sub);

  /* ---------- moderation: @rainshare.dev's page ---------- */
  // What's been hidden, read from the account's own repo, and what each decision is about, read
  // from where that lives (and filled in as it answers).
  async function loadAdmin(){
    if (!moderating()) return;
    const source = S.source, about = S.admin?.about || new Map();
    S.admin = { ...(S.admin || {}), about, loading: true, error: null };
    loadBoard();
    try {
      const list = await source.moderation.list();
      if (S.source !== source) return;
      S.admin = { list, about, loading: false, error: null };
      if (S.view === 'admin') render();
      await pool(list.filter(d => !about.has(d.subject)), 6, async d => { about.set(d.subject, await source.moderation.about(d.subject).catch(() => ({ unread: true }))); });
    } catch (e) { console.warn('rainshare moderation', e); if (S.source === source) S.admin = { list: null, about, loading: false, error: e }; }
    if (S.view === 'admin') render();
  }
  // One thing, as the moderation page shows it: who, and what it says or is called.
  function aboutLine(subject, ab){
    const kind = subjectKind(subject), p = ab?.author || { did: parseUri(subject)?.repo || subject.slice(5) }, at = parseUri(subject);
    const who = a('profile/' + p.did, `${face(p, 'xs')}<b>${esc(nameOf(p))}</b>`, 'rs-who');
    const word = { account: 'Everything from', ask: 'An ask by', comment: 'A comment by', take: 'A take by', delivery: 'Work turned in by', profile: 'The Rainshare name and bio of' }[kind] || 'A record by';
    const said = ab?.title || ab?.text ? `<p class="rs-modtext">${ab.title ? `<b>${esc(ab.title)}</b> ` : ''}${esc(askExcerpt(ab.text || '', 220))}</p>` : '';
    const link = kind === 'ask' && at ? a(`seed/${at.repo}/${at.rkey}`, 'Open it', 'rs-link') : '';
    return `<div class="rs-modwhat"><span>${esc(word)}</span>${who}${link}</div>${!ab ? '<p class="rs-muted">Looking it up…</p>' : said || (kind === 'account' ? '' : `<p class="rs-muted">${ab.gone ? 'It’s been deleted.' : 'It couldn’t be read just now.'} <code>${esc(subject)}</code></p>`)}`;
  }
  function renderAdmin(){
    if (!moderating()) return renderLost();
    title('Moderation');
    const ad = S.admin || {}, f = S.found, decided = new Map((ad.list || []).map(d => [d.subject, d]));
    // Open asks on the board that the checks flagged, the likeliest tricks first, then the newest.
    const flagged = (S.board?.items || []).filter(it => isOpen(it) && !it.hidden && !it.space)
      .map(it => ({ it, flags: concerns(it.value) })).filter(x => x.flags.length)
      .sort((x, y) => Number(alarming(y.flags)) - Number(alarming(x.flags)) || newest(x.it, y.it));
    const can = host.canModerate ? host.canModerate() : true;
    const found = !f ? '' : f.error ? `<p class="rs-err">${plain(f.error)}</p>`
      : `<div class="rs-moditem">${aboutLine(f.subject, f.about)}${decided.has(f.subject) ? `<div class="rs-row"><span class="rs-muted">Already hidden: ${esc(reasonLine(decided.get(f.subject)))}.</span>${unhideBtn(f.subject)}</div>`
        : f.about ? hideForm(f.subject, { account: 'everything from ' + nameOf(f.about.author), ask: 'this ask', comment: 'this comment' }[subjectKind(f.subject)] || 'this') : ''}</div>`;
    return `<div class="rs-admin">
      <header class="rs-admin-head"><h1>Moderation</h1>
        <p class="rs-muted">What you hide here is hidden for everyone: on the board, on its page and in its comments, from the CLI and the MCP server, and in link previews. Each decision is a public record in @${esc(HANDLE)}’s own repo, and only that repo’s count. Unhiding deletes the record.</p></header>
      ${can ? '' : `<p class="rs-note rs-bad">${ico('info')}<span>This sign-in is from before Rainshare asked to write moderation records, so hiding won’t work yet. Sign out and in again.</span></p>`}
      <section class="rs-panel" aria-labelledby="rsFindH"><h2 id="rsFindH">Hide something</h2>
        <form class="rs-form rs-hideform rs-findform" data-rs-form="hide-find">
          <label>A link or an address <small>an ask’s or a person’s page, an at:// address (a comment’s, say), or a handle</small><input name="what" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="https://rainshare.dev/seed/…" value="${esc(f?.input || '')}" required></label>
          <div class="rs-row"><button class="rs-btn rs-quiet" type="submit">Look it up</button></div>
        </form>
        ${found}
      </section>
      <section aria-labelledby="rsFlagH"><div class="rs-hrow"><h2 id="rsFlagH">Needs a look${flagged.length ? ` <span class="rs-count">${flagged.length}</span>` : ''}</h2>${tip('Open asks on the board that Rainshare’s checks flagged (core/scan.js), the likeliest tricks first. The checks are rough: they miss some tricks, and an honest ask can trip one, so read each before hiding it. Comments aren’t checked.')}</div>
        ${!S.board ? listSk(2, 'flagged') : !flagged.length ? '<p class="rs-muted">Nothing open on the board trips the checks right now.</p>'
          : `<ul class="rs-modlist">${flagged.map(({ it, flags }) => `<li class="rs-panel rs-moditem">
            <div class="rs-modwhat">${a(pathOf(it), `<b>${esc(it.value?.title)}</b>`, 'rs-link')}<span class="rs-muted">by ${esc(nameOf(it.author))} · ${esc(ago(it.value?.createdAt))}</span></div>
            <ul class="rs-flags">${flags.map(c => `<li><b>${c.level === 'high' ? 'Likely a trick' : 'Worth a look'}.</b> ${esc(c.said)} <span class="rs-muted">Found: <code>${esc(c.quote)}</code></span></li>`).join('')}</ul>
            <div class="rs-row">${hideBtn(it.uri, 'Hide this ask', flags.some(c => c.id === 'harmful') && !alarming(flags) ? 'harmful' : 'unsafe')}${hideBtn('at://' + it.repo, 'Hide everything from them', 'unsafe')}</div>
            ${S.found?.subject === it.uri ? '' : hideForm(it.uri, 'this ask')}${S.found?.subject === 'at://' + it.repo ? '' : hideForm('at://' + it.repo, 'everything from ' + nameOf(it.author))}
          </li>`).join('')}</ul>`}
      </section>
      <section aria-labelledby="rsHiddenH"><h2 id="rsHiddenH">Hidden${ad.list?.length ? ` <span class="rs-count">${ad.list.length}</span>` : ''}</h2>
        ${ad.error ? `<p class="rs-note rs-bad">${ico('info')}<span>@${esc(HANDLE)}’s server didn’t answer, so what’s hidden can’t be listed. (The board goes on hiding it.) ${plain(ad.error)}</span><button class="rs-link" type="button" data-rs-act="admin-retry">Try again</button></p>`
          : !ad.list ? listSk(2, 'hidden') : !ad.list.length ? '<p class="rs-muted">Nothing’s hidden.</p>'
          : `<ul class="rs-modlist">${ad.list.map(d => `<li class="rs-panel rs-moditem">${aboutLine(d.subject, ad.about?.get(d.subject))}
              <div class="rs-row"><span class="rs-muted">${esc(reasonLine(d))} · ${esc(ago(d.createdAt))}</span>${unhideBtn(d.subject)}</div></li>`).join('')}</ul>`}
      </section>
    </div>`;
  }
  // Looking up what was pasted, so what's about to be hidden is seen first.
  async function submitFind(form){
    const input = String(new FormData(form).get('what') || '').trim(), btn = form.querySelector('[type=submit]');
    if (!input || !moderating()) return;
    btn.disabled = true;
    S.found = { input }; S.modding = null;
    try {
      const subject = await S.source.moderation.subjectFrom(input);
      S.found = { input, subject, about: null };
      S.modding = { subject };
      render();
      const ab = await S.source.moderation.about(subject);
      if (S.found?.subject === subject) S.found.about = ab;
    } catch (e) { S.found = { input, error: e }; }
    render();
    root.querySelector('.rs-findform ~ .rs-moditem input[name="reason"]:checked')?.focus();
  }
  async function submitHide(form){
    const fd = new FormData(form), subject = String(fd.get('subject') || ''), btn = form.querySelector('[type=submit]');
    if (!moderating() || !subject) return;
    btn.disabled = true;
    try {
      await S.source.moderation.hide(subject, { reason: String(fd.get('reason') || ''), note: String(fd.get('note') || '') });
      S.modding = null; if (S.found?.subject === subject) S.found = null;
      toast('Hidden, for everyone.');
      await afterModeration();
    } catch (e) { toast(plainText(e)); btn.disabled = false; }
  }
  async function unhide(subject, el){
    if (!moderating() || !await confirmBox({ title: 'Unhide it?', text: 'It shows again for everyone, as it did before.', yes: 'Unhide', no: 'Cancel' })) return;
    if (el) el.disabled = true;
    try { await S.source.moderation.unhide(subject); toast('Unhidden'); await afterModeration(); }
    catch (e) { toast(plainText(e)); if (el) el.disabled = false; }
  }
  // After a decision, everything on screen is read again with it.
  async function afterModeration(){
    S.board = null; S.boardAt = 0; loadBoard(true);
    if (S.view === 'seed' && S.seed) S.seed = await reread(S.seed).catch(() => S.seed);
    if (S.view === 'person' && S.sub) await loadPerson(S.sub);
    if (S.view === 'admin') await loadAdmin();
    render();
  }

  // Plants marked to turn are handed to the host, which draws the 3D model of the same kind over
  // each picture if it can (../src/plants/live.js). Each redraw takes the old ones down first.
  let turning = [];
  function livePlants(){
    turning.forEach(off => { try { off(); } catch (_) {} }); turning = [];
    if (!host.plant3d) return;
    root.querySelectorAll('canvas[data-rs-plant]').forEach(c => { try { const off = host.plant3d(c, c.dataset.rsPlant, Number(c.dataset.rsKind) || 0); if (off) turning.push(off); } catch (_) {} });
  }

  /* ---------- asking for help with an idea or a project (./post.js draws the steps) ---------- */
  const poster = createPoster({
    root, a, go, href, agree: () => agreeFirst('ask'), board: BOARD_AT, toast, title, plainText, self, viewer, live: () => livePlants(),
    forges: () => host.forges?.() || [], connectForge: host.connectForge ? forge => host.connectForge(forge, S.sub) : null,
    connectGroups: host.connectGroups ? () => host.connectGroups(S.sub) : null,
    source: () => S.source,
    render: () => render(),
    onPosted(){ S.board = null; loadBoard(true); }
  });
  const renderNew = () => {
    if (signedIn()) return poster.view();
    // (Come to ask a group's members: signing in starts with your groups ticked.)
    const group = typeof location !== 'undefined' && new URLSearchParams(location.search).get('group');
    if (group && host.connectGroups) return `${back()}<div class="rs-empty rs-need"><p>Ask ${esc(group)}’s members for help with an idea or a project, and one of them can direct their own agent to do the work. Sign in with your groups first: only the group’s members will see it.</p><button class="rs-btn rs-primary" type="button" data-rs-act="connect-groups">Sign in with your groups</button></div>`;
    return needSignIn('Post an idea or a project you’d like help with, and someone can direct their own agent to do the work. Sign in first: what you post is kept in your own account.');
  };

  /* ---------- render ---------- */
  const datalists = `<datalist id="rsModels">${MODELS.map(m => `<option value="${m}">`).join('')}</datalist><datalist id="rsValues">${VALUES.map(m => `<option value="${m}">`).join('')}</datalist>`;
  // A screen that was waiting, and now isn't: its placeholders dissolve where they stood, and
  // what took their place rises in under them. Only the part that arrived (each region of
  // placeholders is named: see ./skeleton.js), and only as it arrives. A page is often drawn
  // again a moment later (the forge answers, someone's name comes in), so what's under way is
  // carried over to the new drawing and picks up where it was, rather than starting again or
  // being cut off. Anyone who's asked for less motion gets the plain swap.
  const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const RISE = 900, FADE = 320;
  let lastView = null, rising = new Map(), fading = [];   // region -> when it arrived; placeholders on their way out
  function paint(html, view){
    const now = Date.now();
    if (lastView !== view) { rising = new Map(); fading = []; }
    const was = lastView === view && !still() ? [...root.querySelectorAll('[data-rs-sk]')].map(el => ({ el, key: el.dataset.rsSk, at: el.getBoundingClientRect() })) : [];
    root.innerHTML = html;
    lastView = view;
    const box = root.firstElementChild;
    if (!box) return;
    if (was.length) {
      const waiting = new Set([...root.querySelectorAll('[data-rs-sk]')].map(el => el.dataset.rsSk));
      const arrived = was.filter(w => !waiting.has(w.key) && w.at.width && w.at.height), base = box.getBoundingClientRect();
      for (const w of arrived) rising.set(w.key, now);
      for (const { el, at } of arrived.filter(w => !arrived.some(o => o !== w && o.el.contains(w.el)))) {
        el.removeAttribute('data-rs-sk'); el.setAttribute('aria-hidden', 'true'); el.classList.add('rs-sk-out');
        Object.assign(el.style, { left: `${at.left - base.left}px`, top: `${at.top - base.top}px`, width: `${at.width}px`, height: `${at.height}px` });
        fading.push({ el, at: now });
        setTimeout(() => { el.remove(); fading = fading.filter(f => f.el !== el); }, FADE);
      }
    }
    for (const [key, at] of rising) if (now - at > RISE) rising.delete(key);
    if (rising.size) {
      box.dataset.rsIn = [...rising.keys()].join(' ');
      for (const [key, at] of rising) box.style.setProperty(`--rs-at-${key}`, `${at - now}ms`);
    }
    for (const f of fading) { f.el.style.animationDelay = `${f.at - now}ms`; box.appendChild(f.el); }
  }
  // Before it's known who's looking, the address already says which screen is coming.
  const viewOf = sub => isBoard(sub) || /^group\//.test(sub) ? 'board' : /^seed\//.test(sub) ? 'seed' : /^profile\//.test(sub) ? 'person' : /^feedback\//.test(sub) ? 'fbpost' : sub;
  const ahead = sub => ({ board: () => headSk() + boardSk(), seed: () => newHere() + back() + seedSk(), person: () => newHere() + back() + personSk(), feedback: () => headSk() + listSk(4, 'feedback'), fbpost: () => seedSk() })[viewOf(sub)]?.() || '';
  const renderLost = () => { title('Nothing here'); return nothingHere('There’s nothing at this address. The link may have been cut short, or what it led to has been deleted.'); };
  function render(){
    // (Until a screen has been entered with someone to show it to, the address says what to hold its place with.)
    if (!S.source || !S.view) { paint(`<div class="rs">${ahead(S.sub)}</div>`, viewOf(S.sub)); return; }
    const body = { board: renderBoard, group: renderGroup, seed: renderSeed, new: renderNew, me: renderMe, settings: renderSettings, person: renderPerson, agents: renderAgents, feedback: renderFeedback, admin: renderAdmin, terms: renderLegal, privacy: renderLegal, guidelines: renderLegal, releases: renderReleases, lost: renderLost }[S.view]?.() || renderBoard();
    // Redrawing keeps whichever field had focus, and where its cursor was.
    const focus = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null;
    const keep = focus?.name ? { name: focus.name, pos: focus.selectionStart } : null;
    const demo = S.source.demo ? `<p class="rs-note rs-demo">${ico('sky')}<span>An example board with made-up people. Nothing you do here leaves this browser.</span>${host.exitDemo ? `<button class="rs-link" type="button" data-rs-act="exit-demo">${host.exitDemo}</button>` : ''}</p>` : '';
    paint(`<div class="rs rs-v-${S.view}">${demo}${body}${datalists}</div>`, S.view);
    if (keep) {
      const el = root.querySelector(`[name="${keep.name}"]`);
      if (el) { el.focus({ preventScroll: true }); try { if (keep.pos != null) el.setSelectionRange(keep.pos, keep.pos); } catch (_) {} }
    }
    if (S.view === 'board') title(S.sub ? 'The board' : null);
    livePlants();
  }

  // Keep what someone typed in the turn-in and profile forms across re-renders.
  function stash(){
    fb.stash();
    const t = root.querySelector('[data-rs-form="turnin"]');
    if (t) S.drafts.turnIn = Object.fromEntries(new FormData(t));
    for (const kind of ['comment', 'reply']) {
      const f = root.querySelector(`[data-rs-form="${kind}"]`);
      if (f && S.seed) { const fd = new FormData(f); S.drafts[kind] = { uri: S.seed.uri, parent: String(fd.get('parent') || '') || undefined, text: String(fd.get(kind) || '') }; }
    }
    const pr = root.querySelector('[data-rs-form="pull"]');
    if (pr && S.seed) S.drafts.pull = { uri: S.seed.uri, asked: S.drafts.pull?.uri === S.seed.uri ? S.drafts.pull.asked : undefined, ...Object.fromEntries(new FormData(pr)) };
    const tf = root.querySelector('[data-rs-form="accept"] [name=thanks], [data-rs-form="thanks"] [name=thanks]');
    if (tf) S.drafts.thanks = tf.value;
    const vf = root.querySelector('[data-rs-form="vouch"]');
    if (vf && S.vouching) S.vouching.reason = String(new FormData(vf).get('reason') || '');
    const m = root.querySelector('[data-rs-form="me"]');
    if (m && S.form?.profile) readMe(m);
    const hf = root.querySelector('[data-rs-form="hide"]');
    if (hf && S.modding) { const fd = new FormData(hf); S.modding = { ...S.modding, reason: String(fd.get('reason') || '') || undefined, note: String(fd.get('note') || '') }; }
  }
  const rerender = () => { stash(); render(); };

  /* ---------- actions ---------- */
  async function act(name, el){
    const it = S.seed;
    try {
      // Signing in is the host's: it asks who you are and sends you to your server, over this screen.
      if (name === 'signin') { host.signIn?.(S.sub); return; }
      if (name === 'connect-groups') { host.connectGroups?.(S.sub); return; }
      if (name === 'filters') { const was = snapshot(root); S.open.filters = !S.open.filters; S.open.sort = false; render(); settle(root, was); root.querySelector('[data-rs-act="filters"]')?.focus(); return; }
      if (name === 'sorts') { const was = snapshot(root); S.open.sort = !S.open.sort; S.open.filters = false; render(); settle(root, was); root.querySelector('[data-rs-act="sorts"]')?.focus(); return; }
      // (Showing more, you stay where you were; showing fewer, the button comes up with the end of the list, and you with it.)
      if (name === 'archived-more') { const was = snapshot(root); S.open.archived = !S.open.archived; render(); settle(root, was); root.querySelector('[data-rs-act="archived-more"]')?.focus({ preventScroll: !!S.open.archived }); return; }
      if (name === 'done-more') { const was = snapshot(root); S.open.done = !S.open.done; render(); settle(root, was); root.querySelector('[data-rs-act="done-more"]')?.focus({ preventScroll: !!S.open.done }); return; }
      if (name === 'exit-demo') return host.onExitDemo?.();
      if (name === 'feedback-again') return fb.again();
      if (name === 'stage-seen') { stageDismissed = true; try { localStorage.setItem(STAGE_SEEN, '1'); } catch (_) {} root.querySelector('.rs-stage-note')?.remove(); return; }
      if (name === 'take') return sendAgent(it, el);
      // "Change", beside "Direct my agent" when its questions are skipped: they're asked this once.
      if (name === 'send-ask') { const one = S.view === 'seed' ? it : S.shown.find(i => i.uri === el.dataset.rsUri); return sendAgent(one, null, { ask: true }); }
      // Copied without saying so, and now starting on it.
      if (name === 'claim') {
        const r = await claim(it, el); if (!r) return;
        S.seed = r.fresh; toast(`You’re on it, until ${dayOf(dueOf(myTake(r.fresh))) || 'the day you said'}.`); render(); return;
      }
      if (name === 'more-time') {
        await S.source.moreTime(it, daysOf());
        S.seed = await reread(it); S.boardAt = 0; loadBoard();
        toast(`You have until ${dayOf(dueOf(myTake(S.seed))) || 'later'} now.`); render(); return;
      }
      if (name === 'launch-ways') { S.open.ways = !S.open.ways; const box = root.querySelector('#rsLaunch'); if (box && it) { box.outerHTML = renderLaunch(it); root.querySelector('[data-rs-act="launch-ways"]')?.focus(); } return; }
      if (name === 'show-launch') { S.launch = S.launch || sendStart(it).route || 'brief'; rerender(); root.querySelector('#rsLaunch')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (name === 'connect-forge') {
        stash();
        try { sessionStorage.setItem(KEPT, JSON.stringify({ uri: S.view === 'seed' ? it?.uri : null, comment: S.drafts.comment || null, reply: S.reply ? S.drafts.reply || null : null, pull: S.drafts.pull || null, vouching: S.vouching })); } catch (_) {}
        await host.connectForge?.(el.dataset.rsForge, S.sub);
        return;
      }
      if (name === 'pull-retry') { stash(); await loadPull(it, true); return; }
      if (name === 'follow-us') {
        el.disabled = true;
        const r = await followUs();
        toast(r === 'couldnt' ? `That didn’t work. Follow @${HANDLE} on Bluesky instead.` : `You follow @${HANDLE} now, so its messages can reach you.`);
        rerender(); return;
      }
      if (name === 'me-more') { S.open['me-more'] = true; const more = root.querySelector('[data-rs-me-more]'); if (more) { more.hidden = false; el.remove(); } return; }
      if (name === 'ask-fold') {
        // Folded and unfolded in place. Folding keeps the button where it was on screen, so a
        // reader near the end of a long ask isn't thrown back up to its start.
        const body = root.querySelector('#rsAskBody'); if (!body) return;
        const before = el.getBoundingClientRect().top, open = body.hasAttribute('data-rs-folded');
        body.toggleAttribute('data-rs-folded', !open); S.open.ask = open ? it?.uri : null;
        el.setAttribute('aria-expanded', String(open)); el.textContent = open ? 'Show less' : 'Show more';
        if (!open) window.scrollBy(0, el.getBoundingClientRect().top - before);
        return;
      }
      if (name === 'turnin-more') { S.open['turnin-more'] = true; const more = root.querySelector('[data-rs-turnin-more]'); if (more) { more.hidden = false; el.remove(); more.querySelector('select')?.focus(); } return; }
      if (name === 'vouch-cancel') { S.vouching = null; rerender(); return; }
      if (name === 'accept-cancel') { S.accepting = null; S.drafts.thanks = null; rerender(); root.querySelector('[data-rs-accept]')?.focus(); return; }
      if (name === 'thanks-open') { stash(); S.open.thanks = it?.uri; S.drafts.thanks = null; render(); root.querySelector('[data-rs-form="thanks"] input')?.focus(); return; }
      if (name === 'thanks-cancel') { S.open.thanks = null; S.drafts.thanks = null; rerender(); return; }
      // What grew is seen once you've said so; the waiting note steps aside for this visit.
      if (name === 'grew-seen') { grewSeen(); el.closest('.rs-grew')?.remove(); return; }
      if (name === 'up-later') {
        try { sessionStorage.setItem(UP_LATER, JSON.stringify([...new Set([...upLater(), el.dataset.rsUri])])); } catch (_) {}
        el.closest('[data-rs-up]')?.remove(); return;
      }
      if (name === 'waiting-later') {
        try { sessionStorage.setItem(LATER, JSON.stringify([...new Set([...laterOn(), ...waitingOn().map(x => x.uri)])])); } catch (_) {}
        el.closest('[data-rs-waiting]')?.remove(); return;
      }
      if (name === 'act-more') { const st = S.open.act || { filter: 'all', n: ACT_FIRST }; S.open.act = { ...st, n: st.n + ACT_MORE }; render(); return; }
      if (name === 'mod-cancel') { S.modding = null; if (S.found && !S.found.error) S.found = null; rerender(); return; }
      if (name === 'admin-retry') { loadAdmin(); return; }
      if (name === 'reply-cancel') { stash(); S.reply = null; S.drafts.reply = null; render(); return; }
      if (name === 'again') { S.again = it.uri; render(); root.querySelector('[data-rs-form="turnin"] input')?.focus(); return; }
      if (name === 'sprout') { await S.source.update(it, { state: 'sprouted' }); mark(it.uri, 'accept'); S.seed = await reread(it); S.boardAt = 0; loadBoard(); toast('Marked done'); render(); return; }
      if (name === 'drop') {
        if (!await confirmBox({ title: `Drop this ${nounOf(it.value)}?`, text: 'Your take is deleted, so others can see it’s free.', yes: 'Drop it', no: 'Keep it', tone: 'danger' })) return;
        await S.source.drop(it); S.launch = null; toast('Dropped');
      }
      if (name === 'close' || name === 'reopen') { await S.source.update(it, { state: name === 'close' ? 'closed' : 'open' }); toast(name === 'close' ? 'Closed' : 'Reopened'); }
      if (name === 'delete') {
        if (!await confirmBox({ title: `Delete this ${nounOf(it.value)}?`, text: 'This removes the record from your account.', yes: 'Delete', no: 'Keep it', tone: 'danger' })) return;
        await S.source.remove(it); toast('Deleted'); S.board = null; go(BOARD_AT); return;
      }
      if (name === 'add-setup') { stash(); S.form.profile.setups = [...(S.form.profile.setups?.length ? S.form.profile.setups : [{ harness: 'claude-code', models: [] }]), { harness: 'codex', models: [] }]; render(); return; }
      if (name === 'reset-demo') { S.source.reset(); S.form = null; S.board = null; poster.reset(); await loadMine(true); toast('The example board is back to how it started'); go(BOARD_AT); return; }
      if (it && ['drop', 'close', 'reopen'].includes(name)) { S.seed = await reread(it); S.boardAt = 0; loadBoard(); render(); }
    } catch (e) { console.warn('rainshare', name, e); toast(plainText(e)); if (el) el.disabled = false; }
  }
  // The command that suits what they run. For anything else, and for a seed with no repo to
  // clone, there isn't one: the brief is what gets copied, to paste into whatever they use.
  function pickLauncher(ls){
    const want = { 'claude-code': 'claude', codex: 'codex' }[mySetup()?.harness];
    return ls.find(l => l.id === want) || null;
  }
  // Accepting marks the ask done with what they turned in. A vouch, if it was asked for, goes
  // after that: if the vouch fails, the ask is still done, and it can be tried again from the card.
  async function submitAccept(form){
    const v = Object.fromEntries(new FormData(form)), btn = form.querySelector('[type=submit]');
    const it = S.seed, dl = (it?.deliveries || []).find(d => d.uri === v.uri); if (!dl) return;
    const vouch = !!v.vouch, first = dl.repo === viewer() ? null : firstName(dl.author), thanks = first ? String(v.thanks || '').trim() : '';
    if (form.querySelector('[name=vouch]')) { try { localStorage.setItem(ACCEPT_VOUCH, vouch ? '1' : '0'); } catch (_) {} }
    if (btn) btn.disabled = true;
    try { await S.source.update(it, { state: 'sprouted', sproutedWith: [strongRef(dl)], ...(thanks ? { thanks } : {}) }); }
    catch (e) { toast(plainText(e)); if (btn) btn.disabled = false; return; }
    mark(it.uri, 'accept');
    S.drafts.thanks = null;
    let said = first ? `Done. It’s in ${first}’s garden${thanks ? ', with your thanks' : ''}.` : 'Done. It’s in your garden.';
    if (vouch && first) {
      try {
        const evidence = S.source.evidenceFor ? await S.source.evidenceFor(dl).catch(() => []) : [];
        await S.source.vouchFor(dl.repo, { reason: v.reason, evidence });
        said = `Done, and you vouched for ${first}. It’s in their garden.`; loadCircle(true);
      } catch (e) {
        if (e?.name === 'NotConnected') S.unlinked = 'tangled';
        said = `Done. It’s in ${first}’s garden, but the vouch didn’t go through: ${plainText(e)}`;
      }
    }
    S.accepting = null; S.seed = await reread(it); S.boardAt = 0; loadBoard();
    toast(said); render();
  }
  // Thanks said after accepting, or changed: kept with the ask. Left empty, it's taken away.
  async function submitThanks(form){
    const it = S.seed, thanks = String(new FormData(form).get('thanks') || '').trim(), btn = form.querySelector('[type=submit]');
    if (!it) return;
    if (btn) btn.disabled = true;
    try {
      await S.source.update(it, { thanks });
      S.open.thanks = null; S.drafts.thanks = null; S.seed = await reread(it); S.boardAt = 0; loadBoard();
      toast(thanks ? 'Saved. It shows beside the plant in their garden.' : 'Your thanks has been taken away.'); render();
    } catch (e) { toast(plainText(e)); if (btn) btn.disabled = false; }
  }
  async function submitMe(form){
    readMe(form);
    const err = form.querySelector('.rs-err'), btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Saving…'; err.hidden = true;
    try {
      await S.source.saveProfile(S.form.profile, { hidden: S.form.hidden, share: S.form.share });
      await loadMine(true); S.form = null; S.boardAt = 0; loadBoard();
      toast(FEATURES.fit ? 'Saved. Your board is re-sorted for you.' : 'Saved.'); go(BOARD_AT);
    } catch (e) { err.hidden = false; err.innerHTML = plain(e); btn.disabled = false; btn.textContent = 'Save my profile'; }
  }
  // Turning work in, from the form on an ask's page or the dialog from the board: the link (a
  // pull request, or where an idea lives) and, where they're given, what did it, a session link
  // and a note. Turning in something you hadn't said you were on (an agent handed it back) says
  // so first, so the two records agree. Gives back the ask, read again.
  async function turnIn(it, v){
    const url = String(v.url || '').trim(), taken = myTake(it), pullAt = /^at:\/\//.test(url) ? url : undefined;
    const model = v.model ?? (taken?.value?.setup?.models?.[0] || mySetup()?.models?.[0] || '');
    const setup = { harness: v.harness || taken?.value?.setup?.harness || mySetup()?.harness, models: model ? [model] : [] };
    if (!(pullAt ? parseUri(pullAt) : safeHttp(url))) throw new Error(stand(it).idea ? 'That doesn’t look like a link. Paste the address where it lives.' : 'That doesn’t look like a link to a pull request. Paste its address.');
    let now = it;
    if (!taken) { await S.source.take(now, { setup, days: daysOf() }); now = carry(now, await S.source.seed(now.uri, { force: true }) || now); }
    await S.source.turnIn(now, { url: pullAt ? undefined : url, pull: pullAt, sessionUrl: v.sessionUrl, note: v.note, setup });
    mark(now.uri, 'turnin');
    const fresh = await reread(now);
    S.boardAt = 0; loadBoard();
    return fresh;
  }
  async function submitTurnIn(form){
    const v = Object.fromEntries(new FormData(form)), btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    try {
      S.seed = await turnIn(S.seed, v);
      S.drafts.turnIn = null; S.launch = null; S.again = null;
      if (S.handBack) { S.handBack = null; try { history.replaceState(history.state, '', location.pathname); } catch (_) {} }
      toast(`Turned in. It’s with ${firstName(S.seed.author)} now.`); render();
    } catch (e) { toast(plainText(e)); btn.disabled = false; }
  }
  // From the board: the link, and a note if you like, in a short dialog (./turnin.js). Opening the
  // pull request from a pushed branch (Tangled and knotless) is on the ask's own page.
  function turnInDialog(it){
    if (!it) return;
    const sq = it.value || {}, d = describeSubject(sq.subject), forge = d && signedIn() && S.source?.forgePull ? writableForge(sq.subject) : null;
    openTurnIn({
      asker: firstName(it.author), idea: !d,
      forge: d ? FORGE_NAMES[d.forge] || '' : '',
      found: d && signedIn() ? pullsFor(it) : null,
      placeholder: !d ? 'https://…' : { tangled: 'https://tangled.org/…/pulls/…', knotless: 'at://…/dev.knotless.pull/… or its page' }[d.forge] || 'https://github.com/…/pull/…',
      branch: forge ? FORGE_SAID[forge] : null,
      send: async v => { swapIn(await turnIn(it, v)); },
      toPage: () => { S.open.pull = true; go(pathOf(it)); },
      done: sent => { if (sent) render(); },
      error: plainText
    });
  }

  avatarFallback(root);
  root.addEventListener('click', e => {
    const t = e.target, plainClick = !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0;
    const tb = t.closest('[data-rs-tip]'); if (tb) { toggleTip(tb); return; }
    // The paste button at the end of a link's field (the turn-in form's).
    const ps = t.closest('[data-rs-paste]'); if (ps) { pasteInto(ps).then(ok => { if (!ok) toast(PASTE_REFUSED); }); return; }
    const goEl = t.closest('[data-rs-go]');
    if (goEl && plainClick) { e.preventDefault(); stash(); S.toTalk = goEl.dataset.rsTo === 'comments' ? goEl.dataset.rsGo : null; go(goEl.dataset.rsGo); return; }
    const pk = t.closest('[data-rs-pick]'); if (pk) { if (plainClick) { e.preventDefault(); pick(pk.dataset.rsPick); } return; }
    if (t.closest('[data-rs-close-sheet]')) { closeSheet(); return; }
    const tk = t.closest('[data-rs-take]'); if (tk) { sendAgent(S.shown.find(i => i.uri === tk.dataset.rsTake), tk); return; }
    const ti = t.closest('[data-rs-turnin]'); if (ti) { turnInDialog([...(S.shown || []), ...(S.board?.items || [])].find(i => i.uri === ti.dataset.rsTurnin)); return; }
    if (t.closest('.rs-post') && poster.click(t)) return;
    if (t.closest('.rs-fb') && fb.click(t)) return;
    // Sorting and narrowing the board. (The control pressed keeps the focus, or the Filter
    // button does when what was pressed has gone.)
    const refocus = sel => (root.querySelector(sel) || root.querySelector('[data-rs-act="filters"]'))?.focus();
    // (Drawn again, the list shows what moved: ./motion.js.)
    const narrowed = change => { const was = snapshot(root); change(); S.sheet = false; render(); settle(root, was); };
    const wh = t.closest('[data-rs-where]'); if (wh) { narrowed(() => { S.where = wh.dataset.rsWhere; }); refocus(`.rs-filters [data-rs-where="${CSS.escape(S.where)}"]`); return; }
    const fr = t.closest('[data-rs-from]'); if (fr) { narrowed(() => { S.from = fr.dataset.rsFrom; }); refocus(`.rs-filters [data-rs-from="${S.from}"]`); return; }
    // (Picking a sort folds the choices away again, and the focus goes back to the button.)
    const so = t.closest('[data-rs-sort]'); if (so) { narrowed(() => { S.sort = so.dataset.rsSort; try { localStorage.setItem(SORT_KEY, S.sort); } catch (_) {} S.open.sort = false; }); refocus('[data-rs-act="sorts"]'); return; }
    const sh = t.closest('[data-rs-show]'); if (sh) { narrowed(() => { S.show = sh.dataset.rsShow; }); refocus(`.rs-filters [data-rs-show="${S.show}"]`); return; }
    const sg = t.closest('[data-rs-seg] button');
    // Turning it in by its link, or opening the pull request from here (which asks the forge about the repo the first time).
    if (sg && sg.closest('[data-rs-seg="mcp"]')) { S.open.mcp = sg.dataset.v === 'other'; render(); root.querySelector('[data-rs-seg="mcp"] [aria-pressed="true"]')?.focus(); return; }
    if (sg && sg.closest('[data-rs-seg="turn"]')) { stash(); S.open.pull = sg.dataset.v === 'open'; if (S.open.pull && S.seed) loadPull(S.seed); render(); root.querySelector('[data-rs-seg="turn"] [aria-pressed="true"]')?.focus(); return; }
    if (sg && S.view === 'me') {
      const name = sg.closest('[data-rs-seg]').dataset.rsSeg, v = sg.dataset.v;
      stash();
      if (name === 'forecast') { const next = S.form.profile.forecast?.level === v ? undefined : v; S.form.profile.forecast = next ? { ...(S.form.profile.forecast || {}), level: next } : undefined; }
      if (name === 'budget') S.form.profile.budget = S.form.profile.budget === v ? undefined : v;
      render(); return;
    }
    const tgl = t.closest('[data-rs-toggles] button');
    if (tgl) {
      const now = tgl.getAttribute('aria-pressed') !== 'true';
      tgl.setAttribute('aria-pressed', String(now));
      // Plans: "No AI plan" and "Free tiers only" stand alone, and a paid plan (or one written in) clears them.
      if (now && tgl.closest('[data-rs-toggles="plans"]')) {
        const unpaid = UNPAID.includes(tgl.dataset.v), other = tgl.closest('fieldset')?.querySelector('[name="otherPlan"]');
        tgl.parentElement.querySelectorAll('button').forEach(b => { if (b !== tgl && (unpaid || UNPAID.includes(b.dataset.v))) b.setAttribute('aria-pressed', 'false'); });
        if (unpaid && other) other.value = '';
      }
      return;
    }
    // Another way to send it: only its part of the page is redrawn.
    const pl = t.closest('[data-rs-launch]');
    if (pl) {
      const l = ways(S.seed)[+pl.dataset.rsLaunch], box = root.querySelector('#rsLaunch');
      if (l && box) {
        const was = box.querySelector('[data-rs-launch][aria-pressed="true"]')?.getBoundingClientRect();
        S.launch = l.id; box.outerHTML = renderLaunch(S.seed);
        const now = root.querySelector(`#rsLaunch [data-rs-launch="${pl.dataset.rsLaunch}"]`);
        glide(now, was); now?.focus();
      }
      return;
    }
    // The phone's share sheet, for the prompt, and the link that opens it in Claude (the prompt's
    // copied as well, in case the app opens without it filled in).
    const shr = t.closest('[data-rs-share]');
    if (shr) {
      const l = ways(S.seed)[+shr.dataset.rsShare];
      if (l) agreeFirst().then(ok => { if (ok) shareText(l.command).then(r => { if (r === 'failed') copy(l.command, 'Couldn’t share it, so it’s copied instead'); }); });
      return;
    }
    const ow = t.closest('[data-rs-open-web]');
    if (ow && S.seed) {
      const l = ways(S.seed).find(x => x.id === 'web');
      if (!agreed()) { e.preventDefault(); agreeFirst().then(ok => { if (ok) globalThis.open(ow.href, '_blank', 'noopener'); }); return; }
      if (l) { try { navigator.clipboard?.writeText(l.command).catch(() => {}); } catch (_) {} }
      return;
    }
    const cp = t.closest('[data-rs-copy]');
    if (cp) {
      const l = ways(S.seed)[+cp.dataset.rsCopy];
      // (Someone on it since before the note existed reads it here, the first time they copy a command.)
      if (l) agreeFirst().then(ok => { if (ok) { S.launch = l.id; copy(l.command, l.copied, undefined, cp); } });
      return;
    }
    const md = t.closest('[data-rs-md]');
    if (md) {
      const it = S.seed?.uri === md.dataset.rsMd ? S.seed : S.shown.find(i => i.uri === md.dataset.rsMd) || S.board?.items.find(i => i.uri === md.dataset.rsMd);
      // Copying is free; starting on it is worth saying, so two people don't do the same work.
      const free = it && signedIn() && isOpen(it) && it.repo !== viewer() && !myTake(it);
      if (!it) return;
      const send = () => copy(briefFor(it), free ? 'Copied. Paste it into your agent. If you start on it, press “Direct my agent” so nobody doubles up.' : 'Copied the prompt. Paste it into your agent.', undefined, md);
      // Someone else's open ask, on its way to an agent: the first time, the safety note comes first.
      if (it.repo !== viewer() && isOpen(it)) agreeFirst().then(ok => { if (ok) send(); }); else send();
      return;
    }
    const ct = t.closest('[data-rs-copy-text]'); if (ct) { copy(ct.dataset.rsCopyText, ct.dataset.rsCopied || (ct.dataset.rsCopyText.startsWith('git ') ? 'Copied the clone command' : 'Copied the link'), undefined, ct); return; }
    // A pull request found on the forge, claimed by the person whose agent opened it.
    const cl = t.closest('[data-rs-claim]');
    if (cl && S.seed) { stash(); S.drafts.turnIn = { ...(S.drafts.turnIn || {}), url: cl.dataset.rsClaim }; S.handBack = S.again = S.seed.uri; render(); root.querySelector('[data-rs-form="turnin"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const af = t.closest('[data-rs-actf]');
    if (af) { S.open.act = { filter: af.dataset.rsActf, n: Math.max(S.open.act?.n || 0, ACT_FIRST + ACT_MORE) }; render(); root.querySelector(`[data-rs-actf="${CSS.escape(af.dataset.rsActf)}"]`)?.focus(); return; }
    const acc = t.closest('[data-rs-accept]'); if (acc) { stash(); if (S.accepting !== acc.dataset.rsAccept) S.drafts.thanks = null; S.accepting = acc.dataset.rsAccept; render(); root.querySelector('[data-rs-form="accept"] [type=submit]')?.focus(); return; }
    const vo = t.closest('[data-rs-vouch]'); if (vo) { stash(); S.vouching = { did: vo.dataset.rsVouch, evidence: vo.dataset.rsEvidence || null }; render(); root.querySelector('[data-rs-form="vouch"] [name=reason]')?.focus(); return; }
    const uv = t.closest('[data-rs-unvouch]'); if (uv) { takeBackVouch(uv.dataset.rsUnvouch); return; }
    // Replying opens a form at the foot of the comment's thread; deleting is for your own.
    const rp = t.closest('[data-rs-reply]');
    if (rp) { stash(); S.reply = rp.dataset.rsReply; render(); root.querySelector('[data-rs-form="reply"] textarea')?.focus(); return; }
    const uc = t.closest('[data-rs-uncomment]'); if (uc) { uncomment(uc.dataset.rsUncomment, uc); return; }
    // Moderating: a hide form opens where its button was pressed; unhiding asks first.
    const md2 = t.closest('[data-rs-mod]');
    if (md2 && moderating()) { stash(); S.modding = { subject: md2.dataset.rsMod, reason: md2.dataset.rsReason || undefined }; render(); root.querySelector('[data-rs-form="hide"] input[name="reason"]:checked')?.focus(); return; }
    const uh = t.closest('[data-rs-unhide]'); if (uh) { unhide(uh.dataset.rsUnhide, uh); return; }
    const fl = t.closest('[data-rs-fill]');
    if (fl) { const box = fl.closest('form')?.querySelector('textarea'); if (box) { box.value = box.value.trim() ? box.value.trimEnd() + '\n\n' + fl.dataset.rsFill : fl.dataset.rsFill; box.focus(); fl.remove(); } return; }
    const rm = t.closest('[data-rs-remove-setup]'); if (rm) { stash(); S.form.profile.setups.splice(+rm.dataset.rsRemoveSetup, 1); render(); return; }
    const ac = t.closest('[data-rs-act]'); if (ac) { act(ac.dataset.rsAct, ac); }
  });
  root.addEventListener('keydown', e => {
    const menu = e.key === 'Escape' && root.querySelector('details.rs-more[open]');
    if (menu) { menu.open = false; menu.querySelector('summary')?.focus(); return; }
    if (e.key === 'Escape' && S.sheet && narrow()) { closeSheet(); return; }
    // Up and down move through the board's list, and the panel follows.
    const item = e.target.closest?.('.rs-list [data-rs-pick]');
    if (item && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      const all = [...root.querySelectorAll('.rs-list [data-rs-pick]')], next = all[all.indexOf(item) + (e.key === 'ArrowDown' ? 1 : -1)];
      if (next) { e.preventDefault(); next.focus(); if (!narrow()) pick(next.dataset.rsPick); }
    }
  });
  document.addEventListener('click', e => {
    const t = e.target, inMenu = t.closest?.('details.rs-more');
    for (const d of root.querySelectorAll('details.rs-more[open]')) if (d !== inMenu || t.closest('.rs-menu')) d.open = false;
  });
  root.addEventListener('submit', e => {
    const f = e.target.closest('[data-rs-form]'); if (!f) return;
    e.preventDefault();
    if (f.dataset.rsForm === 'post') poster.submit();
    else if (f.dataset.rsForm === 'me') submitMe(f);
    else if (f.dataset.rsForm === 'prefs') submitPrefs(f);
    else if (f.dataset.rsForm === 'notify') submitNotify(f);
    else if (f.dataset.rsForm === 'turnin') submitTurnIn(f);
    else if (f.dataset.rsForm === 'pull') submitPull(f);
    else if (f.dataset.rsForm === 'vouch') submitVouch(f);
    else if (f.dataset.rsForm === 'accept') submitAccept(f);
    else if (f.dataset.rsForm === 'thanks') submitThanks(f);
    else if (f.dataset.rsForm === 'comment' || f.dataset.rsForm === 'reply') submitComment(f);
    else if (f.dataset.rsForm === 'hide') submitHide(f);
    else if (f.dataset.rsForm === 'hide-find') submitFind(f);
    else if (f.dataset.rsForm.startsWith('fb-')) fb.submit(f);
  });
  root.addEventListener('input', e => {
    if (e.target.closest('[data-rs-form="post"]')) poster.typed(e.target);
    // A plan written in is a paid one, so "No AI plan" and "Free tiers only" no longer apply.
    if (e.target.name === 'otherPlan' && e.target.value.trim()) e.target.closest('fieldset')?.querySelectorAll('[data-rs-toggles="plans"] button').forEach(b => { if (UNPAID.includes(b.dataset.v)) b.setAttribute('aria-pressed', 'false'); });
  });
  // A folded section (the feedback page's done and closed posts) stays as it was left when the page is drawn again.
  root.addEventListener('toggle', e => { const d = e.target; if (d?.dataset?.rsFold) S.open[d.dataset.rsFold] = d.open; }, true);
  root.addEventListener('change', e => {
    if (fb.changed(e.target)) return;
    if (e.target.closest('[data-rs-form="post"]')) poster.changed(e.target);
    // Choosing where a branch was pushed changes which branches there are to choose from.
    else if (e.target.name === 'from' && e.target.closest('[data-rs-form="pull"]')) rerender();
    // Vouching as you accept asks why, but only once it's ticked.
    else if (e.target.name === 'vouch' && e.target.closest('[data-rs-form="accept"]')) {
      const why = e.target.closest('form').querySelector('.rs-accept-why'); if (why) why.hidden = !e.target.checked;
    }
  });

  /* ---------- entering a screen ---------- */
  async function show(sub = ''){
    sub = sub.replace(/^\/+|\/+$/g, '');
    if (!S.source) { S.sub = sub; render(); return; }
    if (sub !== S.sub && !(S.view === 'me' && sub === 'me')) S.form = null;
    if (sub !== S.sub) { S.vouching = null; S.accepting = null; S.reply = null; S.modding = null; S.open.thanks = null; S.drafts.thanks = null; }
    S.sub = sub;
    // Not an address Rainshare has. If it's clear what was meant (../core/route.js), go there; if not, say so.
    if (!known(sub)) {
      const meant = reroute(sub);
      if (meant != null && meant !== sub && known(meant)) return go(meant, { replace: true });
      S.view = 'lost'; render(); return;
    }
    if (isBoard(sub)) { S.view = 'board'; render(); loadBoard(); loadCircle(); }
    else if (/^group\//.test(sub)) { S.view = 'group'; loadGroup(sub); loadCircle(); }
    else if (sub === 'new') {
      S.view = 'new';
      // (/new?group=<handle or DID>: asking one of your groups' members, from its page or its own site.)
      const group = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('group') : null;
      if (signedIn()) poster.enter({ group: group && /^[A-Za-z0-9.:_-]{3,253}$/.test(group) ? group : null }); else title('Ask for help');
      render();
    }
    else if (sub === 'me') {
      S.view = 'me'; title('Your profile'); loadBuds(); render();
      if (signedIn() && !S.mine) { await loadMine(); render(); }
      if (signedIn() && S.form && S.form.groups === null) { const g = await S.source.groups().catch(() => []); if (S.form) { S.form.groups = g; rerender(); } }
    }
    else if (sub === 'settings') {
      S.view = 'settings'; title('Settings'); loadFollows(); loadMyGroups(); render();
      if (signedIn() && !S.mine) { await loadMine(); render(); }
    }
    else if (sub === 'agents') { S.view = 'agents'; render(); }
    else if (sub === 'feedback' || /^feedback\//.test(sub)) { S.view = 'feedback'; render(); fb.enter(sub); }
    else if (sub === 'admin') { S.view = 'admin'; render(); loadAdmin(); }
    else if (sub === 'terms' || sub === 'privacy' || sub === 'guidelines') { S.view = sub; render(); }
    else if (sub === 'releases') {
      S.view = 'releases'; render();
      // Come from the bell, to one note: it's scrolled to, once the host has put the new page at its top.
      const id = typeof location !== 'undefined' ? decode(location.hash.slice(1)) : '';
      await null;
      if (id && S.sub === sub) root.querySelector(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'start' });
    }
    else if (/^profile\//.test(sub)) { S.view = 'person'; render(); loadCircle(); loadPerson(sub); }
    else if (/^seed\//.test(sub)) {
      S.view = 'seed'; render(); loadCircle(); await loadSeed(sub);
      if (S.sub !== sub) return;
      // A link that picked up a full stop or a capital on the way here is tried again without it.
      if (S.seedErr && !S.seed) { const meant = reroute(sub); if (meant && meant !== sub && known(meant)) return go(meant, { replace: true }); }
      render();
      // Come from "Comments" on the board, or by a link to them: they're scrolled to.
      const toTalk = S.toTalk === sub || (typeof location !== 'undefined' && location.hash === '#comments');
      S.toTalk = null;
      if (S.launch) (root.querySelector('.rs-moment-note') || root.querySelector('#rsLaunch'))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (toTalk) root.querySelector('#comments')?.scrollIntoView({ block: 'start' });
    }
  }

  return {
    show,
    /** Hand in a (new) data source: on sign-in, sign-out, or switching to the example circle. */
    async setSource(source){
      Object.assign(S, { source, board: null, talk: null, mine: null, follows: undefined, garden: null, buds: null, grew: null, fresh: null, unlinked: null, seed: null, form: null, drafts: {}, pick: null, sheet: false, pull: null, circle: undefined, vouching: null, accepting: null, reply: null, from: 'anyone', sort: savedSort(), show: 'all', where: 'all', group: null, myGroups: undefined, known: {}, admin: null, found: null, modding: null });
      poster.reset(); fb.reset();
      talkAt = 0;
      render();
      tellNotices();
      if (source?.signedIn) { await loadMine(); loadGarden(); welcome(); askMessages(); }
      show(S.sub);
      // (The bell needs the board whichever screen this is.)
      if (source?.signedIn) loadBoard();
    },
    refresh: () => loadBoard(true),
    /** Bring the bell up to date, if it's been a minute: the host asks as it's opened. */
    checkNotices: () => { if (signedIn()) loadBoard(); },
    get source(){ return S.source; }
  };
}
