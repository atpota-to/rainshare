// rainshare.dev. The screens are in ../ui and the data in ../core; this file is the site
// around them:
//
//   /               the home page, signed in or out (the logo leads there): the landing, and
//                   the board under it
//   /board          the board on its own, signed in or out (the bar's "Help someone"); signing
//                   in from the home page lands here
//   /new            asking for help (the bar's "Ask for help")
//   /example/…      the example circle, kept in this browser (nothing in the app links to it)
//   /seed/…, /new, /me, /settings, /profile/…, /agents, /feedback, /terms, /privacy, /guidelines, /releases   Rainshare's own screens (see ../ui/rainshare.js)
//   /signed-in      where your server sends you back after signing in
//
// Signing in is a dialog of its own (./signin.js), opened from here.
import './fonts.css';
import '../ui/rainshare.css';
import './theme.css';
import { createRainshare } from '../ui/rainshare.js';
import { createSource } from '../core/source.js';
import { createDemoSource } from '../core/demo.js';
import { GROUPS, KNOWN_GROUPS, MODERATOR } from '../core/ns.js';
import { boardOf, groupsFrom, standingFrom } from '../core/spaces.js';
import { canModerate, canFollow, canFeedback, canRunBoard, missingFrom, moderatesBoard } from './scope.js';
import { profiles } from '../core/net.js';
// A group's Rainshare space (credentials, signed reads, writes into it) and the group host's
// methods, for private seeds: Atmosphere Groups, on canopy.site.
import * as atp from './spaces.js';
import * as oauth from './oauth.js';
import { openSignIn } from './signin.js';
import { showLanding, hideLanding } from './landing/landing.js';
import { peekWords, peekPeople } from './landing/peek.js';
import { face, avatarFallback } from '../ui/bits.js';
import { noticePanel, countLabel, bellLabel } from '../ui/notices.js';
import { freshIn, markRead, seenFrom, firstSeen } from '../core/notices.js';
import { still, glide, SPRING } from '../ui/motion.js';
import { mountLogo } from './logo/live.js';
import { mountMode } from './mode.js';
// Vercel Web Analytics: page views, including the in-page navigations between screens.
// In production its script is served from this site (/_vercel/insights/), so the
// Content-Security-Policy in vercel.json already allows it; nothing is sent in development.
import { inject } from '@vercel/analytics';

// A page view is counted by its path alone. What follows a ? or a # is left out: a link an
// agent hands back carries a pull request there, and coming back from signing in, a code.
// (The Privacy Policy says so: ../core/legal.js.)
inject({ beforeSend(e){ try { const u = new URL(e.url); return { ...e, url: u.origin + u.pathname }; } catch (_) { return e; } } });
// Day or night, from the toggle in the bar.
mountMode(document.querySelector('#rdMode'));

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = {
  get(k){ try { return JSON.parse(localStorage.getItem('rs:' + k)); } catch (_) { return null; } },
  set(k, v){ try { v == null ? localStorage.removeItem('rs:' + k) : localStorage.setItem('rs:' + k, JSON.stringify(v)); } catch (_) {} }
};

let session = null, me = null, ready = false;
// Someone with no sign-in to restore and none coming back: there's nothing to wait for, so the
// landing and the sign-in button show at once, rather than after the sign-in code has loaded.
const visitor = !oauth.mightBeSignedIn() && !oauth.isCallback();
let forges = [];   // the forges this sign-in lets Rainshare post to for you (knotless, tangled): see ./scope.js
let granted = '';  // everything this sign-in was granted, as a scope: whether @rainshare.dev's can moderate
let withGroups = false; // whether this sign-in reaches your groups' private boards (you ticked "Your groups": ./scope.js)
let stale = [];    // what this sign-in is short of, from before Rainshare asked for it (missingFrom in ./scope.js)
const EXAMPLE = '/example';
const isExample = p => p === EXAMPLE || p.startsWith(EXAMPLE + '/');
const subOf = p => (isExample(p) ? p.slice(EXAMPLE.length) : p).replace(/^\/+/, '');

/* ---------- toasts ---------- */
let toastTimer;
function toast(msg){
  const t = $('#toast'), showing = !t.hidden && !t.classList.contains('out');
  t.textContent = msg; t.hidden = false; t.classList.remove('out');
  // It springs up from the foot of the window (and sinks and fades on the way out, as it always has).
  if (!showing && !still()) t.animate([{ opacity: 0, transform: 'translate(-50%,16px) scale(.95)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 420, easing: SPRING });
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.add('out'); toastTimer = setTimeout(() => { t.hidden = true; }, 300); }, 3200);
}

/* ---------- the two circles ---------- */
const host = kind => ({
  brand: 'rainshare',
  // Nobody to restore and nobody coming back from signing in: the screens needn't wait to say hello.
  visitor: kind === 'real' && visitor,
  // / is the landing with the board under it, so the board has an address of its own (/board).
  landing: kind === 'real',
  navigate,
  toast,
  // Only the circle on screen names the page: the other one goes on loading behind it.
  onTitle: t => { if (kind === (isExample(location.pathname) ? 'example' : 'real')) document.title = t ? `${t} · Rainshare` : 'Rainshare'; },
  // The 3D plants are drawn on demand: the models and three.js load only when one is on screen,
  // and until then (or if WebGL isn't to be had) the picture underneath, of the same kind, is what shows.
  plant3d(canvas, stage, kind){
    let off = null, gone = false;
    import('./plants/live.js').then(m => { if (!gone && canvas.isConnected) off = m.mountPlant(canvas, stage, kind); }).catch(() => {});
    return () => { gone = true; off?.(); };
  },
  // A "Sign in" on any screen opens the sign-in dialog, and signing in comes back to that screen.
  // The query comes along, so a link an agent handed back still has its pull request after signing in.
  signIn: kind === 'real' ? sub => openSignIn({ to: '/' + (sub || '') + location.search }) : null,
  // Posting to knotless or Tangled for you (an issue, a comment, a pull request, a vouch) is
  // asked for at sign-in. A sign-in that was granted less, one that left a forge unticked, or
  // one from before Rainshare asked, can add a forge: the dialog says what's being added and
  // where you're being sent to approve it, and you come back to where you were.
  // The example circle only pretends to post, so there both count as connected.
  forges: () => kind === 'example' ? ['knotless', 'tangled'] : forges,
  // What's open on your board: the landing's way down to it says who's asking, and how many.
  onBoard: kind === 'real' ? peek : null,
  // What's happened on your asks and your work, and what's new on Rainshare: the bell in the bar.
  onNotices: n => noticed(kind, n),
  // Whether this sign-in can write moderation records (only @rainshare.dev's asks to: ./scope.js).
  // One from before it asked is told to sign in again, on the moderation page.
  canModerate: kind === 'real' ? () => canModerate(granted) : null,
  // Whether this sign-in can follow @rainshare.dev for you, when you switch its messages on. One
  // from before it asked is pointed to Bluesky instead. (A server that won't say what it granted is tried.)
  canFollow: kind === 'real' ? () => !granted || canFollow(granted) : null,
  // Whether this sign-in can post, reply and vote on the feedback board, and run it (its
  // moderators'). One from before Rainshare asked is offered "Sign in again" (refreshSignIn).
  canFeedback: kind === 'real' ? () => canFeedback(granted) : null,
  canRunBoard: kind === 'real' ? () => canRunBoard(granted) : null,
  refreshSignIn: kind === 'real' ? () => refreshSignIn() : null,
  connectForge: kind === 'real' ? (forge, sub) => { if (session) openSignIn({ person: me || { did: session.did }, to: '/' + (sub || '') + location.search, forges: [...new Set([...forges, forge])], adding: forge }); } : null,
  // Your groups' private boards (GROUPS in ../core/ns.js) are asked for only when you tick them.
  // A sign-in without them can add them: signed out, signing in starts with them ticked.
  groupsOn: () => kind === 'example' ? GROUPS : withGroups,
  connectGroups: kind === 'real' ? sub => {
    const to = '/' + (sub || '') + location.search;
    if (session) openSignIn({ person: me || { did: session.did }, to, forges, groups: true, adding: 'groups' });
    else openSignIn({ to, groups: true, why: 'Sign in with your groups ticked, and their private boards open for you.' });
  } : null,
  ...(kind === 'example' ? { exitDemo: session ? 'Back to the real board' : 'Sign in for the real board', onExitDemo: () => navigate(session ? '/board' : '/') } : {})
});
let real = null, example = null;
function app(kind){
  if (kind === 'example') {
    if (!example) { example = createRainshare({ root: $('#example'), base: EXAMPLE, host: host('example') }); example.setSource(createDemoSource({ store, groups: GROUPS })); }
    return example;
  }
  real ||= createRainshare({ root: $('#circle'), base: '/', host: host('real') });
  return real;
}

// Your groups on the group host, and each one's Rainshare space (../core/spaces.js). canopy.site
// lists the groups you're in with a method of its own (the spec has none). If it won't, the groups
// Rainshare knows by name (KNOWN_GROUPS) are asked whether you're one of their members.
const groups = {
  async mine(){
    try { return groupsFrom(await atp.callHost(session, 'org.atgrp.internal.getActorGroups', { params: { actor: session.did, limit: 100 } })); }
    catch (e) {
      console.warn('rainshare groups: the host didn’t list them, so asking the ones Rainshare knows', e);
      if (e?.name === 'Denied') throw e;
      const known = await Promise.all(KNOWN_GROUPS.map(async ([did, handle, name]) => {
        const v = await groups.view(did).catch(() => null);
        return v?.member ? { did, handle: v.handle || handle, name: v.name || name, memberCount: v.memberCount } : null;
      }));
      return known.filter(Boolean);
    }
  },
  // A group as you see it: whether you're a member, and whether you could add Rainshare to it.
  view: async did => standingFrom(await atp.callHost(session, 'org.atgrp.internal.getGroup', { params: { group: did } }), did),
  // Each group's Rainshare is always at the same address. Whether it's there shows when it's read,
  // unless the host's view of the group lists its spaces and it isn't one of them.
  async board(did){
    const v = await groups.view(did).catch(() => null);
    if (v && !v.member) return { space: null, member: false, canAdd: false };
    return { space: v?.space === null ? null : boardOf(did), member: true, canAdd: !!v?.canAdd };
  }
};
function sourceNow(){
  if (!session) return createSource();
  const agent = { did: session.did, fetchHandler: (path, init) => session.fetchHandler(path, init) };
  // Without your groups (not ticked at sign-in, or GROUPS off in ../core/ns.js), every seed is public.
  if (!GROUPS || !withGroups) return createSource({ agent });
  return createSource({
    agent,
    spaces: {
      read: (space, cs) => atp.readSpace(session, space, cs),
      create: (space, c, rec) => atp.createOwn(session, space, c, rec),
      put: (space, c, k, rec) => atp.putOwn(session, space, c, k, rec),
      del: (space, c, k) => atp.deleteOwn(session, space, c, k)
    },
    groups
  });
}

/* ---------- the way down from the landing to the board ---------- */
// Under the sign-in: the faces of whoever's asking, how many asks are open, and an arrow down
// to them. The garden's people are made up; these are real. It's on the page from the first
// paint with placeholders (index.html), so the way down shows at once; once the board has
// loaded, the real faces and count fade in over them, and if nothing's open it goes.
const peekLink = $('#rdPeek');
avatarFallback(peekLink);
let peekGone = 0;
function peek(items){
  const words = peekWords((items || []).map(it => it.value));
  clearTimeout(peekGone);
  if (!words) {
    // (it fades, then gives its room back)
    peekLink.classList.remove('in');
    peekLink.removeAttribute('aria-busy');
    peekGone = setTimeout(() => { peekLink.hidden = true; }, 600);
    return;
  }
  const wordsBox = peekLink.querySelector('.rd-peek-words');
  if (!peekLink.classList.contains('wait') && wordsBox.textContent === words && !peekLink.hidden) {
    // (the same count as before: only the faces might have changed)
    peekLink.querySelector('.rd-peek-faces').innerHTML = peekPeople(items).map(p => face(p)).join('');
    return;
  }
  const shown = !peekLink.hidden && peekLink.classList.contains('in');
  const from = shown ? peekLink.getBoundingClientRect().width : 0;
  peekLink.hidden = false;
  peekLink.style.width = '';
  peekLink.querySelector('.rd-peek-faces').innerHTML = peekPeople(items).map(p => face(p)).join('');
  wordsBox.textContent = words;
  peekLink.classList.remove('wait');
  peekLink.removeAttribute('aria-busy');
  peekLink.classList.add('in');
  // The pane eases from the placeholders' width to the real words'.
  const to = peekLink.getBoundingClientRect().width;
  if (!shown || Math.abs(to - from) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  peekLink.classList.add('grow');
  peekLink.style.width = from + 'px';
  peekLink.getBoundingClientRect();
  peekLink.style.width = to + 'px';
  const done = e => { if (e && e.propertyName !== 'width') return; peekLink.classList.remove('grow'); peekLink.style.width = ''; peekLink.removeEventListener('transitionend', done); };
  peekLink.addEventListener('transitionend', done);
  setTimeout(done, 700);
}
function toBoard(){
  // (tapped before the board's had a chance to draw its head, it goes to where the board will be)
  const head = $('#circle .rs-head') || $('#circle');
  if (!head) return;
  head.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  // (and on from there, for whoever's using the keyboard)
  const h = head.querySelector('h1,h2');
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

/* ---------- moving around ---------- */
function route(){
  showMenu(false); showBell(false);
  const path = location.pathname, kind = isExample(path) ? 'example' : 'real', sub = subOf(path);
  $('#example').hidden = kind !== 'example';
  $('#circle').hidden = kind !== 'real';
  // The home page is the same signed in or out, so it shows at once, without waiting to find out.
  const landing = kind === 'real' && !sub;
  $('#landing').hidden = !landing;
  // Its two buttons are the way in from there, so the bar leaves its tabs out. "Make one" is for
  // someone with no account, so it's not there for whoever's signed in (or about to be).
  $('.rd-nav').hidden = landing;
  $('#landing .rd-new').hidden = !!session || (!ready && !visitor);
  // Nothing in the app leads to the example circle: its people and asks are made up, and its
  // pages look enough like real ones to be taken for them. It's there at /example for whoever
  // has the address. Its tab shows only while you're in it, so every one of its pages says
  // where you are.
  $('[data-tab="example"]').hidden = kind !== 'example';
  landing ? showLanding() : hideLanding();
  // The bar has the two things to do here: help someone (the board, and an ask's page) and ask
  // for help. (Your profile isn't either, nor is someone else's, nor are the pages in the footer.)
  const top = sub.split('/')[0];
  const tab = kind === 'example' ? 'example' : landing ? null : top === 'new' ? 'new' : !top || top === 'board' || top === 'seed' ? 'circle' : null;
  // (The tab's tint slides over from the one you were on.)
  const was = document.querySelector('.rd-nav [aria-current="true"]');
  document.querySelectorAll('[data-tab]').forEach(a => a.setAttribute('aria-current', String(a.dataset.tab === tab)));
  const now = document.querySelector('.rd-nav [aria-current="true"]');
  if (was && now && was !== now) glide(now, was);
  app(kind).show(sub);
  // (The bell is the example board's while you're on it, and yours everywhere else.)
  renderBell();
}
// Going to another page fades from one to the other, and what the two share travels between
// them: an ask's title and plant, from its card or the panel beside the board to its own page,
// and back. The screens mark those with data-rs-vt (../ui/rainshare.js). Where the browser can't
// (or someone's asked for less motion), the page changes at once, as it always did. The
// browser's own Back and Forward aren't faded: it puts the page back where it was scrolled to
// as it lands, and a transition would get in the way of that.
function navigate(path, o = {}){
  const go = () => {
    if (location.pathname !== path) history[o.replace ? 'replaceState' : 'pushState'](null, '', path);
    route();
    scrollTo({ top: 0 });
  };
  if (o.replace || !document.startViewTransition || still() || document.hidden) return go();
  const from = travellers(), names = new Map([...from.keys()].map((k, i) => [k, 'rs-vt-' + i]));
  let to = new Map();
  name(from, names);
  const t = document.startViewTransition(() => { name(from, null); go(); to = travellers(names); name(to, names); });
  t.finished.finally(() => name(to, null));
}
// What's marked to travel and on screen now, one of each (the panel's first, where it's showing),
// `only` the ones that were on the page before, if that's asked.
function travellers(only = null){
  const got = new Map(), vh = innerHeight;
  for (const el of [...document.querySelectorAll('.rs-side [data-rs-vt]'), ...document.querySelectorAll('[data-rs-vt]')]) {
    const k = el.dataset.rsVt;
    if (got.has(k) || (only && !only.has(k))) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > vh || getComputedStyle(el).visibility === 'hidden') continue;
    got.set(k, el);
    if (got.size >= 16) break;
  }
  return got;
}
function name(els, names){
  for (const [k, el] of els) {
    el.style.viewTransitionName = names ? names.get(k) : '';
    el.classList.toggle('rd-vt-title', !!names && k.startsWith('title:'));
  }
}
addEventListener('popstate', route);
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-nav]');
  if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); navigate(a.getAttribute('href')); }
  if (e.target.closest('[data-signout]')) signOut();
  if (e.target.closest('[data-refresh]')) refreshSignIn();
  if (e.target.closest('#rdPeek') && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); toBoard(); }
  // The bar's "Sign in": the dialog, and you come back to the page you were on (the example
  // board isn't yours to come back to, and from the home page it's on to the board: see boot).
  if (e.target.closest('[data-signin]')) openSignIn({ to: isExample(location.pathname) ? '/' : location.pathname + location.search });
  // The landing's two buttons: signed in, straight to the board or to asking; signed out, the
  // same dialog, saying what it's for, and on to them. (Tapped while a sign-in is still being
  // restored, they wait to find out which.)
  const start = e.target.closest('[data-start]');
  if (start) { const s = START[start.dataset.start] || START.board, go = () => session ? navigate(s.to) : openSignIn(s); ready || visitor ? go() : settled.then(go); }
  // "Make one", for someone with no account yet: the dialog, at the hosts to make one with.
  if (e.target.closest('[data-signup]')) openSignIn({ making: true, to: isExample(location.pathname) ? '/' : location.pathname + location.search });
});

/* ---------- you ---------- */
// Signed in, the bar has only your face, so it keeps to one row on a phone. It opens a little
// menu under it: who you're signed in as, which is the way to your profile, your settings, and "Sign out".
// It closes when you pick something, tap anywhere else, press Escape or tab away.
const meBox = $('#rdMe');
avatarFallback(meBox);
let menuOpen = false;
function renderMe(){
  const box = meBox;
  if (!ready && !visitor) { box.innerHTML = ''; return; }
  if (!session) { menuOpen = false; box.innerHTML = `<button class="rd-btn" type="button" data-signin title="Sign in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4"/></svg><span>Sign in</span></button>`; return; }
  const p = me || { did: session.did };
  const name = p.displayName || (p.handle ? '@' + p.handle : 'You'), handle = p.displayName && p.handle ? '@' + p.handle : '';
  box.innerHTML = `<button class="rd-who" type="button" aria-expanded="false" aria-controls="rdMenu" aria-label="Signed in as ${esc(name)}${stale.length ? ', and asked to sign in again' : ''}" title="Signed in as ${esc(name)}">${face(p)}${stale.length ? '<span class="rd-who-dot" aria-hidden="true"></span>' : ''}</button>`
    + `<div class="rd-menu" id="rdMenu" hidden>`
    + `<a class="rd-menu-you" href="/me" data-nav>${face(p)}<span class="rd-menu-name"><span class="rd-sr">Your profile: </span><b>${esc(name)}</b>${handle ? `<small>${esc(handle)}</small>` : ''}</span><svg class="rd-menu-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a>`
    // A sign-in from before Rainshare asked for what it asks for now: the way to sign in again, until you do.
    + (stale.length ? `<button type="button" class="rd-menu-again" data-refresh><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"/></svg><span>Sign in again<small>for what’s new on Rainshare</small></span></button>` : '')
    // How "Direct my agent" works for you, and messages from @rainshare.dev: a page of their own, apart from your profile.
    + `<a href="/settings" data-nav><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/></svg>Settings</a>`
    // @rainshare.dev's own sign-in has its moderation page here, and nobody else's mentions it.
    + (session.did === MODERATOR ? `<a href="/admin" data-nav><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l7 2.6v5.5c0 4.2-3 7.6-7 8.9-4-1.3-7-4.7-7-8.9V6.1z"/><path d="M9 12l2 2 4-4"/></svg>Moderation</a>` : '')
    // Directing your agent from a terminal, or letting it do the Rainshare side itself: setup, so it's here rather than in the bar.
    + `<a href="/agents" data-nav><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M7.5 10l2.5 2-2.5 2M12.5 14.5h4"/></svg>CLI &amp; MCP</a>`
    + `<a href="/feedback" data-nav><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z"/></svg>Feedback</a>`
    + `<hr>`
    + `<button type="button" data-signout><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 20H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h3M15 16l4-4-4-4M19 12H9"/></svg>Sign out</button>`
    + `</div>`;
  showMenu(menuOpen);
}
function showMenu(open){
  menuOpen = open;
  const who = meBox.querySelector('.rd-who'), menu = meBox.querySelector('.rd-menu');
  if (!who || !menu) return;
  who.setAttribute('aria-expanded', String(open));
  if (open) { showBell(false); menu.classList.remove('rd-closing'); menu.hidden = false; return; }
  // It shrinks back into your face, the way it came out of it.
  shrink(menu);
}
// A menu or panel from the bar going away: back into what opened it, unless motion's been turned down.
function shrink(menu){
  if (menu.hidden || menu.classList.contains('rd-closing')) return;
  if (still()) { menu.hidden = true; return; }
  let wait = 0;
  const end = e => { if (e.target === menu) done(); };
  const done = () => {
    clearTimeout(wait); menu.removeEventListener('animationend', end);
    if (menu.classList.contains('rd-closing')) { menu.classList.remove('rd-closing'); menu.hidden = true; }
  };
  menu.addEventListener('animationend', end);
  wait = setTimeout(done, 300);
  menu.classList.add('rd-closing');
}
document.addEventListener('click', e => {
  if (e.target.closest('.rd-who')) showMenu(!menuOpen);
  // (anything picked in it, or anywhere off it)
  else if (menuOpen && (!e.target.closest('.rd-menu') || e.target.closest('a,button'))) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menuOpen) { showMenu(false); meBox.querySelector('.rd-who')?.focus(); }
});
meBox.addEventListener('focusout', e => { if (menuOpen && e.relatedTarget && !meBox.contains(e.relatedTarget)) showMenu(false); });
/* ---------- the bell ---------- */
// Signed in, beside your face: how much has happened on your asks and your work since you last
// opened it, and what's new on Rainshare. The screens work out what there is (../core/notices.js)
// and hand it over through onNotices; this keeps what you've seen, in this browser, for each
// account. Opening it marks all of it seen, and what was new stays lit for as long as it's open.
// On the example board it's the example's, and says so.
const bellBox = $('#rdBell');
avatarFallback(bellBox);
const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 10.2a5.8 5.8 0 0 1 11.6 0v3.4l1.7 2.7a.9.9 0 0 1-.8 1.4H5.3a.9.9 0 0 1-.8-1.4l1.7-2.7z"/><path d="M9.8 20.2a2.4 2.4 0 0 0 4.4 0"/></svg>';
const told = { real: null, example: null };
let bellOpen = false, lit = new Set(), lastCount = 0;
const shownKind = () => isExample(location.pathname) ? 'example' : 'real';
const seenKey = did => 'notices-seen:' + did;
// (The first time there's nothing kept, where that account starts is kept at once, so that what
// counts as new doesn't move along with the clock until the bell is first opened.)
function seenBy(did){
  let s = seenFrom(store.get(seenKey(did)));
  if (!s) { s = firstSeen(); store.set(seenKey(did), s); }
  return s;
}
function noticed(kind, n){ told[kind] = n; if (kind === shownKind()) renderBell(); }
function renderBell(){
  const n = told[shownKind()];
  if (!n?.viewer) { showBell(false); bellBox.hidden = true; lastCount = 0; return; }
  if (!bellBox.firstChild) bellBox.innerHTML = `<button class="rd-bell-btn" type="button" aria-expanded="false" aria-controls="rdBellPanel">${BELL}<span class="rd-bell-count" aria-hidden="true" hidden></span></button>`
    + `<div class="rd-bell-panel" id="rdBellPanel" role="region" aria-labelledby="rdBellTitle" hidden></div>`;
  bellBox.hidden = false;
  let seen = seenBy(n.viewer);
  const fresh = freshIn(n.list, seen);
  // Whatever arrives while it's open is seen as it arrives.
  if (bellOpen && fresh.size) { for (const k of fresh) lit.add(k); store.set(seenKey(n.viewer), seen = markRead(n.list, seen)); }
  const count = bellOpen ? 0 : fresh.size, btn = bellBox.querySelector('.rd-bell-btn'), badge = btn.querySelector('.rd-bell-count');
  badge.textContent = countLabel(count); badge.hidden = !count;
  btn.setAttribute('aria-label', bellLabel(count)); btn.title = bellLabel(count);
  // More than there was: it rings, once.
  if (count > lastCount && !still()) { btn.classList.remove('rd-bell-swing'); void btn.offsetWidth; btn.classList.add('rd-bell-swing'); }
  lastCount = count;
  if (bellOpen) bellBox.querySelector('.rd-bell-panel').innerHTML = noticePanel(n, { href: sub => (shownKind() === 'example' ? EXAMPLE + '/' : '/') + sub, fresh: lit });
}
function showBell(open){
  const btn = bellBox.querySelector('.rd-bell-btn'), panel = bellBox.querySelector('.rd-bell-panel'), n = told[shownKind()];
  if (!btn || !panel) return;
  if (open && n?.viewer) {
    if (!bellOpen) {
      const seen = seenBy(n.viewer);
      lit = freshIn(n.list, seen);
      store.set(seenKey(n.viewer), markRead(n.list, seen));
      // (and anything new since the screens last looked is asked for, if it's been a minute)
      app(shownKind()).checkNotices?.();
    }
    bellOpen = true; showMenu(false);
    btn.setAttribute('aria-expanded', 'true');
    panel.classList.remove('rd-closing'); panel.hidden = false;
    renderBell();
    return;
  }
  if (!bellOpen) return;
  bellOpen = false;
  btn.setAttribute('aria-expanded', 'false');
  shrink(panel);
}
document.addEventListener('click', e => {
  if (e.target.closest('.rd-bell-btn')) showBell(!bellOpen);
  // (anything picked in it, or anywhere off it)
  else if (bellOpen && (!e.target.closest('.rd-bell-panel') || e.target.closest('a,button'))) showBell(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && bellOpen) { showBell(false); bellBox.querySelector('.rd-bell-btn')?.focus(); }
});
bellBox.addEventListener('focusout', e => { if (bellOpen && e.relatedTarget && !bellBox.contains(e.relatedTarget)) showBell(false); });
// Opened in another tab, it's seen in this one too.
addEventListener('storage', e => { if (String(e.key || '').startsWith('rs:notices-seen:')) renderBell(); });
async function signOut(){
  const s = session; session = null; me = null; forges = []; granted = ''; stale = []; withGroups = false;
  atp.forgetCredentials();
  await oauth.signOut(s);
  renderMe(); await app('real').setSource(sourceNow()); toast('Signed out'); navigate('/');
}
/* ---------- signing in again ---------- */
// What your server grants is fixed when you sign in, so a sign-in from before Rainshare asked for
// something (the feedback board, settings, following @rainshare.dev) goes on without it. The
// dialog says what's new and sends you to say yes to it, and you come back where you were,
// still signed in as you. It opens by itself once a visit, in a tab that has nothing else open,
// and stays in the menu under your face until you've done it.
const roleOf = did => ({ moderator: did === MODERATOR, boardModerator: moderatesBoard(did) });
function refreshSignIn(){
  if (!session) return;
  showMenu(false);
  openSignIn({ person: me || { did: session.did }, to: location.pathname + location.search, refreshing: stale.length ? stale : ['feedback'] });
}
const OFFERED = 'rs:signin-again';
function offerRefresh(){
  const did = session?.did;
  try { if (!did || sessionStorage.getItem(OFFERED) === did) return; } catch (_) { return; }
  setTimeout(() => {
    // (Not over another dialog, nor once you've moved on to sign in or out.)
    if (session?.did !== did || !stale.length || document.querySelector('dialog[open]')) return;
    try { sessionStorage.setItem(OFFERED, did); } catch (_) {}
    refreshSignIn();
  }, 1500);
}

// Where the landing's two buttons lead once you're signed in, and what the dialog says first.
const START = {
  board: { to: '/board', why: 'Sign in, then pick something to help with.' },
  new: { to: '/new', why: 'Sign in, then say what you’d like help with. It’s kept in your own account.' }
};

/* ---------- boot ---------- */
// Once it's known whether you're signed in.
let settle;
const settled = new Promise(r => { settle = r; });
async function boot(){
  renderMe();
  // The logo starts moving: until now it was a picture of itself.
  try { mountLogo($('#rdLogo'), { touch: $('.rd-logo') }); } catch (e) { console.warn('The logo stays a picture', e); }
  route();
  let r = null;
  try { r = await oauth.start(); }
  catch (e) { console.warn('sign-in', e); toast(/denied|cancel/i.test(String(e?.message)) ? 'Sign-in was cancelled' : 'Sign-in didn’t finish. Try again.'); }
  if (r?.redirecting) return;
  if (r?.session) {
    session = r.session; forges = r.forges || []; granted = r.scope || ''; withGroups = !!r.groups;
    atp.forgetCredentials();
    stale = missingFrom(granted, roleOf(session.did));
    profiles([session.did]).then(m => { me = m.get(session.did); renderMe(); }, () => {});
  }
  // Back from signing in, to where you were, except that the home page is for before you're in:
  // from there, it's on to the board.
  if (oauth.isCallback() || location.pathname === '/signed-in') {
    const to = r?.to && r.to !== '/signed-in' ? new URL(r.to, location.origin) : null;
    history.replaceState(null, '', !to || to.pathname === '/' ? '/board' + (to ? to.search + to.hash : '') : to.pathname + to.search + to.hash);
  }
  ready = true; settle();
  renderMe();
  route();
  // (Handing over the source shows the screen the address points at: there's nothing left to route.)
  await app('real').setSource(sourceNow());
  if (stale.length) offerRefresh();
}
boot();
