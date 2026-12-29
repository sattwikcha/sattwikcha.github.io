// Workbench: tabs, and the correlation graph (select a node to light up what it is linked to).
import { nodes, edges } from './data/graph.js';
const KIND = { hub: 'Profile', employer: 'Employer', result: 'Result', domain: 'Defence layer', tool: 'Tool or framework' };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function initWorkbench() {
    initTabs();
    const found = document.querySelector('[data-graph]');
    if (!found)
        return;
    const svg = found;
    const panel = document.querySelector('[data-insight]');
    const summary = panel.innerHTML;
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const els = new Map();
    svg.querySelectorAll('[data-node]').forEach((g) => els.set(g.dataset.node, g));
    const lines = [...svg.querySelectorAll('.ge')];
    const toggle = document.querySelector('[data-show-tools]');
    let selected = null;
    // Pop the map in the first time it scrolls into view.
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((en) => { if (en.some((x) => x.isIntersecting)) {
            svg.classList.add('is-in');
            io.disconnect();
        } }, { threshold: 0.2 });
        io.observe(svg);
    }
    else
        svg.classList.add('is-in');
    const fit = () => svg.setAttribute('viewBox', toggle.checked ? '215 10 950 620' : '215 10 690 620');
    const neighbours = (id) => {
        const set = new Set();
        edges.forEach((e) => {
            if (e.a === id)
                set.add(e.b);
            if (e.b === id)
                set.add(e.a);
        });
        if (!toggle.checked)
            [...set].forEach((n) => { if (byId.get(n).kind === 'tool')
                set.delete(n); });
        return set;
    };
    function select(id) {
        selected = id;
        svg.classList.toggle('has-focus', !!id);
        els.forEach((g) => g.classList.remove('is-sel', 'is-near'));
        lines.forEach((l) => l.classList.remove('is-hot'));
        if (!id) {
            panel.innerHTML = summary;
            return;
        }
        const near = neighbours(id);
        els.get(id)?.classList.add('is-sel');
        near.forEach((n) => els.get(n)?.classList.add('is-near'));
        lines.forEach((l) => {
            const a = l.dataset.a, b = l.dataset.b;
            if ((a === id && near.has(b)) || (b === id && near.has(a)))
                l.classList.add('is-hot');
        });
        const n = byId.get(id);
        const chips = [...near].map((x) => byId.get(x)).sort((p, q) => order(p) - order(q))
            .map((x) => `<button type="button" class="corr-chip corr-${x.kind}" data-go="${x.id}">${esc(x.label)}</button>`).join('');
        panel.innerHTML = `
      <p class="insight-kind">${n.kind === 'domain' && (n.id === 'd-audit' || n.id === 'd-build') ? 'Supporting area' : KIND[n.kind]}</p>
      <h3 class="insight-title">${esc(n.title)}</h3>
      <p>${esc(n.detail)}</p>
      <p class="insight-sub">Correlated with ${near.size} ${near.size === 1 ? 'entity' : 'entities'}</p>
      <div class="corr-chips">${chips}</div>
      <button type="button" class="btn btn-ghost insight-back" data-go="">Back to overview</button>`;
        window.dispatchEvent(new CustomEvent('kv:emote', { detail: { emotion: 'thinking', ms: 900 } }));
    }
    const order = (n) => ['hub', 'employer', 'domain', 'result', 'tool'].indexOf(n.kind);
    els.forEach((g, id) => {
        g.addEventListener('click', () => select(selected === id ? null : id));
        g.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                select(selected === id ? null : id);
            }
            if (e.key === 'Escape')
                select(null);
        });
    });
    panel.addEventListener('click', (e) => {
        const b = e.target.closest('[data-go]');
        if (!b)
            return;
        const id = b.dataset.go || null;
        if (id && byId.get(id).kind === 'tool' && !toggle.checked) {
            toggle.checked = true;
            svg.classList.remove('no-tools');
            fit();
        }
        select(id);
        if (id)
            els.get(id)?.focus({ preventScroll: true });
    });
    svg.addEventListener('click', (e) => { if (e.target === svg)
        select(null); });
    toggle.addEventListener('change', () => {
        svg.classList.toggle('no-tools', !toggle.checked);
        fit();
        if (selected)
            select(selected);
    });
    // Zoom: widen the drawing inside its scroll box.
    const wrap = document.querySelector('[data-graph-wrap]');
    let zoom = 1;
    document.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
        const d = Number(b.dataset.zoom);
        zoom = d === 0 ? 1 : Math.min(2, Math.max(1, zoom + d * 0.25));
        svg.style.width = `${zoom * 100}%`;
        svg.style.height = `${zoom * 600}px`;
        if (d === 0)
            wrap.scrollLeft = 0;
    }));
    // On narrow screens, start with Sattwik in view.
    if (wrap.scrollWidth > wrap.clientWidth)
        wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) * 0.55;
    document.querySelector('[data-ask-next]')?.addEventListener('click', async () => {
        const { getMascot } = await import('./mascot/mascot.js');
        const m = getMascot();
        if (m)
            await m.openChat('ask');
    });
}
function initTabs() {
    const root = document.querySelector('[data-tabs]');
    if (!root)
        return;
    const tabs = [...root.querySelectorAll('[role="tab"]')];
    const show = (t, focus = false) => {
        tabs.forEach((x) => {
            const on = x === t;
            x.setAttribute('aria-selected', String(on));
            x.tabIndex = on ? 0 : -1;
            document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
        });
        if (focus)
            t.focus();
    };
    tabs.forEach((t, i) => {
        t.addEventListener('click', () => show(t));
        t.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight')
                show(tabs[(i + 1) % tabs.length], true);
            if (e.key === 'ArrowLeft')
                show(tabs[(i - 1 + tabs.length) % tabs.length], true);
        });
    });
}
