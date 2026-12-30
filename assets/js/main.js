import { person } from './data/cv.js?v=8b163fb5';
import { initIncidents } from './game/incidents.js?v=8b163fb5';
import { initWorkbench } from './graph.js?v=8b163fb5';
import { initRadar } from './radar.js?v=8b163fb5';
import { getMascot } from './mascot/mascot.js?v=8b163fb5';
import { watchTitleCase } from './titlecase.js?v=8b163fb5';
import { initLogo } from './logo.js?v=8b163fb5';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- Nav current section ---------- */
function initNav() {
    const links = $$('.nav a');
    const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
    const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
            if (!en.isIntersecting)
                return;
            links.forEach((l) => l.removeAttribute('aria-current'));
            const a = map.get(en.target.id);
            a?.setAttribute('aria-current', 'true');
            // Phones: the section row scrolls sideways, so keep the current one in the middle.
            const row = a?.closest('.nav');
            if (a && row && row.scrollWidth > row.clientWidth) {
                const r = a.getBoundingClientRect();
                row.scrollTo({ left: row.scrollLeft + r.left - (innerWidth - r.width) / 2, behavior: reducedMotion() ? 'auto' : 'smooth' });
            }
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach((s) => io.observe(s));
    // Phones: the section row steps aside while reading down and returns on the way up.
    let last = scrollY;
    addEventListener('scroll', () => {
        const y = scrollY;
        if (Math.abs(y - last) < 8)
            return;
        document.documentElement.classList.toggle('nav-away', y > last && y > 160);
        last = y;
    }, { passive: true });
}
/* ---------- Top search: asks Kavach ---------- */
async function askChat(q) {
    const m = getMascot() ?? (await import('./mascot/mascot.js?v=8b163fb5')).initMascot(); // asked before Analyst Octo has loaded
    if (!m)
        return;
    await m.openChat('ask');
    if (!q)
        return;
    const input = document.querySelector('#kv-input');
    const chatForm = document.querySelector('.kv-form');
    if (input && chatForm) {
        input.value = q;
        chatForm.requestSubmit();
    }
}
addEventListener('kv:ask', (e) => askChat(e.detail?.q || ''));
const suggestions = [
    'What do you do at PB Pay?', 'Have you led a team?', 'Which SIEM tools have you used?', 'Which audits have you handled?',
    'How do you cut alert noise?', 'What have you built?', 'Tell me about SandFort', 'What are your results?',
];
const escHtml = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** The ask bar: suggested questions and section shortcuts, by mouse, touch or keyboard. */
function initSearch() {
    const form = $('[data-search]');
    if (!form)
        return;
    const input = form.elements.namedItem('q');
    const panel = $('#ask-list', form);
    const toggle = $('[data-search-toggle]');
    const html = document.documentElement;
    const sections = $$('.nav a').map((a) => ({ a, label: a.textContent.trim(), icon: a.querySelector('svg').outerHTML }));
    let items = [], active = -1;
    const setActive = (i) => {
        active = i;
        const opts = $$('[role="option"]', panel);
        opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
        if (i >= 0) {
            input.setAttribute('aria-activedescendant', opts[i].id);
            opts[i].scrollIntoView({ block: 'nearest' });
        }
        else
            input.removeAttribute('aria-activedescendant');
    };
    const close = () => {
        panel.hidden = true;
        setActive(-1);
        input.setAttribute('aria-expanded', 'false');
        html.classList.remove('search-open');
        toggle?.setAttribute('aria-expanded', 'false');
    };
    const ask = (q) => { input.value = ''; form.classList.remove('has-value'); input.blur(); close(); askChat(q); };
    const draw = () => {
        const raw = input.value.trim(), q = raw.toLowerCase();
        form.classList.toggle('has-value', !!raw);
        const hit = (t) => !q || ` ${t.toLowerCase()}`.includes(` ${q}`); // from the start of a word
        const qs = suggestions.filter(hit).slice(0, 4);
        const ss = sections.filter((x) => hit(x.label));
        items = [];
        const option = (cls, icon, text, run) => {
            items.push({ run });
            return `<div role="option" id="ask-o${items.length - 1}" class="${cls}" aria-selected="false">${icon}<span>${text}</span></div>`;
        };
        const bubble = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 4h12a1.500 1.500 0 0 1 1.500 1.500v7A1.500 1.500 0 0 1 16 14H9l-4 3v-3H4a1.500 1.500 0 0 1-1.500-1.500v-7A1.500 1.500 0 0 1 4 4Z"/></svg>';
        let out = '';
        if (raw && !qs.some((t) => t.toLowerCase() === q))
            out += `<div role="group" aria-label="Your question">${option('ask-opt ask-own', bubble, `Ask “${escHtml(raw)}”`, () => ask(raw))}</div>`;
        if (qs.length)
            out += `<div role="group" aria-label="Ask Analyst Octo"><p class="ask-h" aria-hidden="true">Ask Analyst Octo</p>${qs.map((t) => option('ask-opt', bubble, t, () => ask(t))).join('')}</div>`;
        if (ss.length)
            out += `<div role="group" aria-label="Jump to a section"><p class="ask-h" aria-hidden="true">Jump to</p><div class="ask-jumps">${ss.map((x) => option('ask-jump', x.icon, x.label, () => { input.value = ''; form.classList.remove('has-value'); input.blur(); close(); x.a.click(); })).join('')}</div></div>`;
        panel.innerHTML = out;
        setActive(-1);
    };
    const open = () => { draw(); panel.hidden = false; input.setAttribute('aria-expanded', 'true'); };
    const focusBar = () => { html.classList.add('search-open'); toggle?.setAttribute('aria-expanded', 'true'); input.focus(); };
    toggle?.addEventListener('click', focusBar);
    $('[data-search-close]', form)?.addEventListener('click', () => { input.value = ''; close(); toggle?.focus(); });
    input.addEventListener('focus', open);
    input.addEventListener('click', () => { if (panel.hidden)
        open(); });
    input.addEventListener('input', () => { if (panel.hidden)
        open();
    else
        draw(); });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            if (input.value) {
                input.value = '';
                draw();
            }
            else {
                close();
                input.blur();
            }
            return;
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')
            return;
        e.preventDefault();
        if (panel.hidden)
            open();
        const n = items.length;
        if (n)
            setActive(e.key === 'ArrowDown' ? (active + 1) % n : (active <= 0 ? n : active) - 1);
    });
    // Keep focus in the field while an option is pressed, so the click lands.
    panel.addEventListener('pointerdown', (e) => e.preventDefault());
    panel.addEventListener('click', (e) => {
        const o = e.target.closest('[role="option"]');
        if (o)
            items[+o.id.slice(5)].run();
    });
    addEventListener('pointerdown', (e) => { if (!panel.hidden && !form.contains(e.target))
        close(); });
    form.addEventListener('focusout', (e) => { if (e.relatedTarget && !form.contains(e.relatedTarget))
        close(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); if (active >= 0)
        items[active].run();
    else
        ask(input.value.trim()); });
    addEventListener('keydown', (e) => {
        const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
        if ((e.key === '/' && !typing) || (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey))) {
            e.preventDefault();
            focusBar();
        }
    });
    // Show what can be asked: the hint changes while the bar is idle. Phones have room for the question only.
    const small = matchMedia('(max-width: 480px)');
    const hint = (q) => { input.placeholder = small.matches ? q : `Ask Analyst Octo: “${q}”`; };
    hint(suggestions[1]);
    if (!reducedMotion()) {
        let k = 1;
        window.setInterval(() => {
            if (document.hidden || document.activeElement === input || input.value)
                return;
            k = (k + 1) % suggestions.length;
            hint(suggestions[k]);
        }, 5000);
    }
}
/* ---------- Reading progress, along the bottom edge of the top bar ---------- */
function initProgress() {
    const bar = $('[data-topbar]');
    if (!bar)
        return;
    let queued = false;
    const set = () => {
        queued = false;
        const max = document.documentElement.scrollHeight - innerHeight;
        bar.style.setProperty('--read', String(max > 0 ? Math.min(1, scrollY / max) : 0));
    };
    const queue = () => { if (!queued) {
        queued = true;
        requestAnimationFrame(set);
    } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    set();
}
/* ---------- Profile at a glance ---------- */
function initGlance() {
    const dlg = $('#glance');
    if (!dlg)
        return;
    $$('[data-open-glance]').forEach((b) => b.addEventListener('click', () => {
        dlg.showModal();
        window.dispatchEvent(new CustomEvent('kv:emote', { detail: { emotion: 'excited', ms: 1800 } }));
    }));
    $$('[data-close-glance]', dlg).forEach((a) => a.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg)
        dlg.close(); });
}
/* ---------- Experience details label ---------- */
function initDetails() {
    $$('.log-details').forEach((d) => {
        const s = d.querySelector('summary');
        d.addEventListener('toggle', () => { s.textContent = d.open ? 'Hide the detail' : 'Show the detail'; });
    });
}
/* ---------- Skills filters and evidence ---------- */
function initSkills() {
    const filters = $$('.filter');
    const rows = $$('.matrix tbody tr');
    filters.forEach((f) => f.addEventListener('click', () => {
        filters.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
        const cat = f.dataset.cat;
        let k = 0;
        rows.forEach((r) => {
            r.hidden = cat === 'Core' ? !('core' in r.dataset) : cat !== 'All' && r.dataset.cat !== cat;
            if (!r.hidden) {
                r.style.setProperty('--i', String(k++));
                r.classList.remove('m-in');
                void r.offsetWidth;
                r.classList.add('m-in');
            }
        });
    }));
    $$('.skill-btn').forEach((b) => b.addEventListener('click', () => {
        const ev = document.getElementById(b.getAttribute('aria-controls'));
        const open = b.getAttribute('aria-expanded') !== 'true';
        b.setAttribute('aria-expanded', String(open));
        ev.hidden = !open;
    }));
}
/* ---------- Defence layers ---------- */
function initLayers() {
    const rings = $$('[data-layer]');
    rings.forEach((b) => b.addEventListener('click', () => {
        rings.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        $$('[data-layer-panel]').forEach((p) => p.toggleAttribute('data-off', p.dataset.layerPanel !== b.dataset.layer));
        window.dispatchEvent(new CustomEvent('kv:emote', { detail: { emotion: 'happy', ms: 1000 } }));
    }));
}
/* ---------- Light / dark ---------- */
/* ---------- Toast and copy ---------- */
let toastTimer = 0;
export function toast(text) {
    const t = $('[data-toast]');
    if (!t)
        return;
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => t.classList.remove('on'), 2200);
}
function initCopy() {
    // The email address is not shown on the page; the button copies it.
    $$('[data-copy-email]').forEach((b) => { b.dataset.copy = person.email; });
    $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(b.dataset.copy);
            toast(`${b.dataset.copyLabel || 'Text'} copied`);
        }
        catch {
            toast('Couldn’t copy. Select the text and copy it instead.');
        }
    }));
}
/* ---------- KPI count-up, once, when the tiles come into view ---------- */
function initCountUp() {
    const tiles = $$('[data-count]');
    if (!tiles.length || matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
    const run = (el) => {
        const m = el.textContent.match(/^([+−-]?)(\d+)(.*)$/);
        if (!m)
            return;
        const [, pre, num, post] = m, target = Number(num), t0 = performance.now();
        const step = (now) => {
            const k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3);
            el.textContent = `${pre}${Math.round(target * e)}${post}`;
            if (k < 1)
                requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) {
        run(x.target);
        io.unobserve(x.target);
    } }), { threshold: 0.6 });
    tiles.forEach((t) => io.observe(t));
}
/* ---------- Contact form: mailto ---------- */
export function mailtoLink(subject, body) {
    return `mailto:${person.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
function initContact() {
    const form = $('[data-contact]');
    if (!form)
        return;
    const err = $('.form-error', form);
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const name = String(fd.get('name') || '').trim();
        const msg = String(fd.get('message') || '').trim();
        const company = String(fd.get('company') || '').trim();
        if (!name || !msg) {
            err.hidden = false;
            err.textContent = !name ? 'Add your name so Sattwik knows who is writing.' : 'Add a short message before opening your email app.';
            (!name ? form.querySelector('#c-name') : form.querySelector('#c-msg')).focus();
            return;
        }
        err.hidden = true;
        const subject = `Hello from ${name}${company ? `, ${company}` : ''}`;
        const body = `${msg}\n\n${name}${company ? `\n${company}` : ''}`;
        window.location.href = mailtoLink(subject, body);
        const sent = $('.ct-sent', form);
        if (sent)
            sent.hidden = false;
        window.dispatchEvent(new CustomEvent('kv:emote', { detail: { emotion: 'love', ms: 2500 } }));
    });
}
/* ---------- Lab (lazy) ---------- */
/* ---------- Lab progress: 0 of 3 done, then a closing card ---------- */
function initLabProgress() {
    const box = $('[data-lab-progress]');
    if (!box)
        return;
    const done = new Set();
    addEventListener('lab:done', (e) => {
        const id = e.detail;
        if (done.has(id))
            return;
        done.add(id);
        box.querySelector(`[data-lp="${id}"]`)?.classList.add('is-done');
        box.querySelector('[data-lp-n]').textContent = String(done.size);
        if (done.size === 3) {
            const c = $('[data-lab-complete]');
            if (c)
                c.hidden = false;
        }
    });
}
function initLab() {
    const panes = $$('[data-lab-pane]');
    if (!panes.length)
        return;
    const mount = async (pane) => {
        if (pane.dataset.mounted)
            return;
        pane.dataset.mounted = '1';
        if (pane.dataset.labPane === 'kql')
            (await import('./lab/kql.js?v=8b163fb5')).mount(pane);
        if (pane.dataset.labPane === 'phish')
            (await import('./lab/phish.js?v=8b163fb5')).mount(pane);
    };
    // Load each drill when it comes near the screen.
    const io = new IntersectionObserver((en) => en.forEach((x) => {
        if (x.isIntersecting) {
            mount(x.target);
            io.unobserve(x.target);
        }
    }), { rootMargin: '300px' });
    panes.forEach((p) => io.observe(p));
}
/* ---------- Mascot (after the page is usable) ---------- */
function initMascot() {
    const start = () => import('./mascot/mascot.js?v=8b163fb5').then((m) => m.initMascot());
    const ric = window.requestIdleCallback;
    if (ric)
        ric(start, { timeout: 1500 });
    else
        setTimeout(start, 300);
}
document.documentElement.classList.replace('no-js', 'js');
initLogo();
initIncidents();
initWorkbench();
initRadar();
initSearch();
initProgress();
initNav();
initGlance();
initLayers();
initDetails();
initSkills();
initContact();
initCopy();
initCountUp();
initLab();
initLabProgress();
watchTitleCase();
if (document.readyState === 'complete')
    initMascot();
else
    addEventListener('load', initMascot, { once: true });
