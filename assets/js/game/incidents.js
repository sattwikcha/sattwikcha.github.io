// Incidents page: the visitor classifies five incidents. Each right call closes one and unlocks a CV chapter.
import { alerts } from '../data/game.js?v=8b163fb5';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const emote = (emotion, ms = 1600) => window.dispatchEvent(new CustomEvent('kv:emote', { detail: { emotion, ms } }));
export function initIncidents() {
    const root = document.querySelector('[data-game]');
    if (!root)
        return;
    const $ = (s) => root.querySelector(s);
    const $$ = (s) => Array.from(root.querySelectorAll(s));
    const done = new Set();
    const missed = new Set();
    let current = alerts[0].id;
    let coachEmotion = 'happy';
    let talkUntil = 0;
    const coach = $('[data-coach]');
    const end = $('[data-end]');
    const say = (text, e) => {
        coach.textContent = text.charAt(0).toUpperCase() + text.slice(1);
        coachEmotion = e;
        talkUntil = performance.now() + Math.min(2600, 400 + text.length * 30);
    };
    function select(id) {
        current = id;
        $$('[data-alert]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.alert === id)));
        $$('[data-row]').forEach((r) => r.toggleAttribute('data-selected', r.dataset.row === id));
        $$('[data-alert-card]').forEach((c) => c.toggleAttribute('data-off', c.dataset.alertCard !== id));
    }
    function hud() {
        const n = done.size;
        const right = [...done].filter((id) => !missed.has(id)).length;
        $('[data-hud-done]').textContent = String(n);
        $('[data-hud-left]').textContent = String(alerts.length - n);
        $('[data-hud-score]').textContent = `${right} / ${alerts.length}`;
        $('[data-hud-meter]').style.setProperty('--w', `${(right / alerts.length) * 100}%`);
        $('[data-end-score]').textContent = `You got ${right} of ${alerts.length} right first time.`;
        root.dataset.resolved = String(n);
        root.toggleAttribute('data-all-done', n === alerts.length);
        end.hidden = n < alerts.length;
    }
    function reset() {
        done.clear();
        missed.clear();
        $$('[data-alert-card]').forEach((c) => c.removeAttribute('data-resolved'));
        $$('[data-row]').forEach((r) => {
            r.removeAttribute('data-resolved');
            const s = r.querySelector('[data-status]');
            s.textContent = 'New';
            s.className = 'pill pill-new';
        });
        select(alerts[0].id);
        hud();
        say('is this a real threat? Pick a verdict.', 'happy');
    }
    function verdict(v) {
        const a = alerts.find((x) => x.id === current);
        if (done.has(a.id))
            return;
        const card = $(`[data-alert-card="${a.id}"]`);
        if (v !== a.answer) {
            missed.add(a.id);
            say(`look again. ${a.hint}`, 'thinking');
            emote('thinking', 1800);
            card.classList.remove('shake');
            void card.offsetWidth;
            card.classList.add('shake');
            return;
        }
        done.add(a.id);
        card.setAttribute('data-resolved', '');
        const row = $(`[data-row="${a.id}"]`);
        row.setAttribute('data-resolved', '');
        const s = row.querySelector('[data-status]');
        s.textContent = 'Closed';
        s.className = 'pill pill-ok';
        hud();
        const left = alerts.length - done.size;
        if (left) {
            say(`good call. Closed, and a chapter unlocked: ${a.chapter.title}. ${left} to go.`, 'excited');
            emote('excited', 1400);
        }
        else {
            say('queue clear. Thanks for covering the shift!', 'love');
            window.dispatchEvent(new CustomEvent('lab:done', { detail: 'sim' }));
            emote('love', 2400);
            end.querySelector('a')?.focus({ preventScroll: true });
            end.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' });
        }
    }
    $$('[data-alert]').forEach((b) => b.addEventListener('click', () => {
        select(b.dataset.alert);
        if (matchMedia('(max-width: 1100px)').matches)
            $(`[data-alert-card="${current}"]`).scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    }));
    $$('[data-verdict]').forEach((b) => b.addEventListener('click', () => verdict(b.dataset.verdict)));
    $$('[data-next]').forEach((b) => b.addEventListener('click', () => {
        const next = alerts.find((x) => !done.has(x.id));
        if (!next)
            return;
        select(next.id);
        const h = $(`#alert-${next.id}-h`);
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
        if (h.getBoundingClientRect().top < 70)
            h.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
    }));
    $('[data-reset]').addEventListener('click', () => { reset(); $('[data-alert]').focus(); });
    reset();
    root.dataset.ready = 'true';
    // Copilot avatar: the AI ring "talks" while the line is fresh.
    const av = $('[data-sprite]');
    let talkT = 0;
    const talk = () => {
        av.classList.toggle('kv-talking', performance.now() < talkUntil);
        av.dataset.emotion = coachEmotion;
        clearTimeout(talkT);
        if (performance.now() < talkUntil)
            talkT = window.setTimeout(talk, Math.max(60, talkUntil - performance.now()));
    };
    new MutationObserver(talk).observe($('[data-coach]'), { childList: true, characterData: true, subtree: true });
    talk();
}
