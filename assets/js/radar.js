// Threat radar: a simulated IOC feed on a dotted world map. Indicators fly from their region to the SOC.
// Fictional indicators; the handling and tools come from the CV.
import { kinds, regions, stages, indicator, mix, actions, SOC } from './data/radar.js?v=8b163fb5';
import { MAP_W, MAP_H, LAT_TOP, LAT_BOT } from './data/worldmap.js?v=8b163fb5';
const SVGNS = 'http://www.w3.org/2000/svg';
const SWEEP = 6000, BATCH = 12, MAX = 30;
const kindOf = (t) => kinds.find((k) => k.id === t);
const regionOf = (id) => regions.find((g) => g.id === id);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ist = (d, sec = true) => d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: sec ? '2-digit' : undefined });
const statusLabel = { open: 'Open', triage: 'In triage', contained: 'Contained' };
const px = (lat, lon) => [((lon + 180) / 360) * MAP_W, ((LAT_TOP - lat) / (LAT_TOP - LAT_BOT)) * MAP_H];
const [SX, SY] = px(SOC.lat, SOC.lon);
// Seeded so the first screen looks the same for every visitor.
let seed = 20261228;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const svgEl = (tag, attrs) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs))
        e.setAttribute(k, String(v));
    return e;
};
export function initRadar() {
    const root = document.querySelector('[data-radar]');
    if (!root)
        return;
    const $ = (s) => root.querySelector(s);
    const svg = $('[data-rd-svg]');
    const placeEls = [...root.querySelectorAll('.rd-place')];
    const arcsG = $('[data-rd-arcs]'), blipsG = $('[data-rd-blips]'), tagsG = $('[data-rd-tags]');
    const feed = $('[data-rd-feed]'), detail = $('[data-rd-detail]');
    const statusEl = $('[data-rd-status]'), nextEl = $('[data-rd-next]'), countsEl = $('[data-rd-counts]');
    const events = [];
    const active = new Set(kinds.map((k) => k.id));
    let query = '', selected = 0, nextId = 1, fetched = 0, countdown = BATCH, lastFetch = new Date();
    const statusOf = (e, now = performance.now()) => (e.call || now >= e.doneAt ? 'contained' : now >= e.triageAt ? 'triage' : 'open');
    const score = { calls: 0, best: 0, ok: 0, ms: 0, beat: 0, reported: false };
    const scoreEl = $('[data-rd-score]');
    const matches = (e) => active.has(e.type) && (!query || `${kindOf(e.type).label} ${kindOf(e.type).code} ${e.ind} ${regionOf(e.region).label}`.toLowerCase().includes(query));
    const scanPhase = () => ((svg.getCurrentTime?.() ?? performance.now() / 1000) * 1000) % SWEEP;
    /** Builds the persistent SVG for one event: an arc to the SOC, a packet in flight and a blip at the source. */
    function mount(e) {
        const blip = svgEl('g', { class: 'rd-blip', 'data-ev': e.id, transform: `translate(${e.x.toFixed(1)} ${e.y.toFixed(1)})`, role: 'button', tabindex: -1, 'aria-label': kindOf(e.type).label });
        const delay = ((e.x / MAP_W) * SWEEP - scanPhase() + SWEEP) % SWEEP - SWEEP;
        blip.style.setProperty('--d', `${delay.toFixed(0)}ms`);
        blip.append(svgEl('circle', { class: 'rd-halo', r: 9 }), svgEl('circle', { class: 'rd-dot', r: 3.6 }));
        blipsG.append(blip);
        e.els = { blip };
        if (e.region === 'in')
            return;
        const dist = Math.hypot(SX - e.x, SY - e.y);
        const lift = Math.min(160, dist * 0.32);
        const cx = (e.x + SX) / 2, cy = Math.min(e.y, SY) - lift;
        const d = `M${e.x.toFixed(1)} ${e.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${SX.toFixed(1)} ${SY.toFixed(1)}`;
        const arc = svgEl('path', { class: 'rd-arc', d, 'data-ev': e.id });
        const pkt = svgEl('circle', { class: 'rd-pkt', r: 2.6 });
        const dur = (2.2 + dist / 260).toFixed(2);
        const mot = svgEl('animateMotion', { dur: `${dur}s`, repeatCount: 'indefinite', path: d, begin: `${(-rnd() * 3).toFixed(2)}s` });
        pkt.append(mot);
        arcsG.append(arc, pkt);
        e.els.arc = arc;
        e.els.pkt = pkt;
    }
    function unmount(e) { e.els?.blip.remove(); e.els?.arc?.remove(); e.els?.pkt?.remove(); }
    function spawn(ageMs = 0) {
        const type = mix[Math.floor(rnd() * mix.length)];
        const pool = regions.filter((g) => g.id !== 'in');
        const region = type === 'dlp' ? 'in' : pool[Math.floor(rnd() * pool.length)].id;
        const cities = regionOf(region).cities;
        const [la, lo] = cities[Math.floor(rnd() * cities.length)];
        const jit = region === 'in' ? 0 : 1.6;
        const [x, y] = px(la + (rnd() - 0.5) * jit, lo + (rnd() - 0.5) * jit * 1.4);
        const k = kindOf(type), born = performance.now() - ageMs;
        const e = {
            id: nextId++, type, region, ind: indicator(type, rnd), x, y, born, at: new Date(Date.now() - ageMs),
            triageAt: born + 5000 + rnd() * 5000, doneAt: born + 16000 + rnd() * 14000 + k.stage * 3000,
        };
        events.unshift(e);
        fetched++;
        mount(e);
        while (events.length > MAX) {
            const old = events.pop();
            if (old.id === selected)
                selected = 0;
            unmount(old);
        }
        return e;
    }
    const mapWrap = root.querySelector('.rd-map-wrap');
    const isMini = () => mapWrap.clientWidth < 480;
    function drawMap() {
        const now = performance.now();
        const shown = [];
        for (const e of events) {
            const st = statusOf(e, now), vis = matches(e), sel = e.id === selected;
            const cls = `st-${st}${sel ? ' is-sel' : ''}${vis ? '' : ' is-off'}`;
            if (e.st !== st || e.els.blip.dataset.cls !== cls) {
                e.els.blip.setAttribute('class', `rd-blip ${cls}`);
                e.els.blip.dataset.cls = cls;
                e.els.arc?.setAttribute('class', `rd-arc ${cls}`);
                e.els.pkt?.setAttribute('class', `rd-pkt ${cls}`);
                e.st = st;
            }
            if (vis)
                shown.push(e);
        }
        // DX-cluster style call-outs: one per source spot, newest first, stacked when they share a place.
        const stack = new Map();
        const mini = isMini();
        const zoom = Math.min(mini ? 3.4 : 1.7, Math.max(1, 11 / (9.5 * ((tagsG.ownerSVGElement.clientWidth || MAP_W) / MAP_W))));
        const boxes = [];
        let tags = '';
        shown.slice(0, 16).forEach((e) => {
            if (mini && e.id !== selected)
                return; // small map: dots only, plus a label for the one picked
            const k = kindOf(e.type), st = statusOf(e, now);
            const key = `${Math.round(e.x / 30)}:${Math.round(e.y / 30)}`;
            const n = stack.get(key) || 0;
            stack.set(key, n + 1);
            if (n > 2)
                return;
            const w = (k.code.length * 7.4 + 12) * zoom;
            const right = e.x < MAP_W - 70 * zoom;
            const tx = right ? e.x + 7 : e.x - 7 - w, ty = e.y - 20 * zoom - n * 18 * zoom;
            boxes.push([tx, ty, tx + w, ty + 15 * zoom]);
            tags += `<g class="rd-tag st-${st}${e.id === selected ? ' is-sel' : ''}" data-ev="${e.id}" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${zoom.toFixed(2)})"><rect width="${(w / zoom).toFixed(1)}" height="15" rx="2.5"/><text x="${(w / zoom / 2).toFixed(1)}" y="11" text-anchor="middle">${k.code}</text></g>`;
        });
        tagsG.innerHTML = tags;
        boxes.push([SX - 54, SY + 8, SX + 54, SY + 36]);
        placeEls.forEach((t) => {
            const x = +t.getAttribute('x'), y = +t.getAttribute('y'), half = t.textContent.length * 3.6 + 2;
            t.classList.toggle('is-hid', boxes.some((b) => x + half > b[0] && x - half < b[2] && y + 3 > b[1] && y - 10 < b[3]));
        });
        return shown;
    }
    function drawFeed(list) {
        const now = performance.now();
        feed.innerHTML = list.slice(0, 12).map((e) => {
            const st = statusOf(e, now), k = kindOf(e.type);
            return `<li><button type="button" class="rd-item${e.id === selected ? ' is-sel' : ''}" data-ev="${e.id}" aria-pressed="${e.id === selected}">
        <span class="rd-time">${ist(e.at)}</span><span class="rd-code st-${st}">${k.code}</span>
        <span class="rd-ind">${esc(e.ind)}</span><span class="rd-meta">${esc(k.label)} · ${esc(regionOf(e.region).label)} · ${statusLabel[st]}</span></button></li>`;
        }).join('') || '<li class="rd-empty">No threats to show. Turn a filter back on.</li>';
        const c = { open: 0, triage: 0, contained: 0 };
        list.forEach((e) => c[statusOf(e, now)]++);
        countsEl.innerHTML = `<span class="st-open">${c.open} open</span><span class="st-triage">${c.triage} in triage</span><span class="st-contained">${c.contained} contained</span>`;
        kinds.forEach((k) => { const b = root.querySelector(`[data-kind-count="${k.id}"]`); if (b)
            b.textContent = String(events.filter((e) => e.type === k.id).length); });
        statusEl.textContent = `${list.length} threat${list.length === 1 ? '' : 's'}`;
    }
    const actionLabel = (a) => actions.find((x) => x.id === a).label;
    function drawScore() {
        if (!score.calls) {
            scoreEl.innerHTML = 'Fake threats arrive every few seconds. You decide what to do.';
            return;
        }
        scoreEl.innerHTML = `<b>Your shift:</b> ${score.calls} call${score.calls > 1 ? 's' : ''} · <span class="ok">${score.best} right</span>${score.ok ? ` · ${score.ok} close` : ''} · ${(score.ms / score.calls / 1000).toFixed(1)} s average`;
    }
    function drawDetail() {
        const e = events.find((x) => x.id === selected);
        if (!e) {
            detail.innerHTML = `
        <div class="rd-cta">
          <span class="rd-cta-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg></span>
          <h3 class="rd-cta-h">Your turn: make the call</h3>
          <p class="rd-cta-short">Tap a threat on the map or in the feed, then choose what to do with it.</p>
          <ol class="rd-cta-steps">
            <li><span><b>Pick a threat</b> on the map or in the feed</span></li>
            <li><span><b>Choose an action</b>: block, isolate, escalate or tune out</span></li>
            <li><span><b>See what I would do</b>, and where I have done it</span></li>
          </ol>
          <button type="button" class="btn btn-primary rd-cta-go" data-rd-start>Start with the latest threat</button>
        </div>`;
            return;
        }
        const k = kindOf(e.type), st = statusOf(e);
        const head = `
      <div class="rd-d-head"><span class="rd-code st-${st}">${k.code}</span><h3>${esc(k.label)}</h3><button type="button" class="rd-d-close" data-rd-close aria-label="Close details">✕</button></div>
      <p class="rd-d-ind">${esc(e.ind)}</p>
      <dl class="rd-d-grid">
        <div><dt>Kill-chain stage</dt><dd>${esc(stages[k.stage])}</dd></div>
        <div><dt>Seen from</dt><dd>${esc(regionOf(e.region).label)}</dd></div>
        <div><dt>Layer</dt><dd>${esc(k.layer)}</dd></div>
        <div><dt>Status</dt><dd class="st-${st}">${e.call ? 'Closed by you' : st === 'contained' ? esc(k.action) : statusLabel[st]}</dd></div>
      </dl>`;
        if (!e.call) {
            detail.innerHTML = head + `
      <h4>Your call</h4>
      <div class="rd-acts" role="group" aria-label="Your call">${actions.map((a) => `<button type="button" class="rd-act" data-rd-act="${a.id}"><b>${a.label}</b><span>${a.hint}</span></button>`).join('')}</div>
      ${st === 'contained' ? '<p class="rd-d-note">The SOC already contained this one, but you can still make the call.</p>' : ''}`;
            return;
        }
        const v = e.call.verdict;
        const verdict = v === 'best' ? 'Right call. That is exactly what I would do.' : v === 'ok' ? `Close. I would ${actionLabel(k.best).toLowerCase()} first.` : `Not quite. I would ${actionLabel(k.best).toLowerCase()}.`;
        const report = score.calls >= 5 && !score.reported ? (score.reported = true, `
      <div class="rd-report"><h4>Shift report</h4><p>${score.best} of ${score.calls} calls matched my playbook${score.ok ? `, ${score.ok} were close` : ''}, at ${(score.ms / score.calls / 1000).toFixed(1)} seconds a call. This is my day job at PB Pay, with SLAs on every one.</p><a class="rd-ask" href="#contact">Talk to me about the role</a></div>`) : '';
        detail.innerHTML = head + `
      <div class="rd-verdict v-${v}"><b>${verdict}</b><span>You chose: ${esc(actionLabel(e.call.action))}, in ${(e.call.ms / 1000).toFixed(1)} s.</span></div>
      <p class="rd-d-why">${esc(k.why)}</p>
      ${report}
      <h4>My playbook</h4>
      <ol class="rd-steps">${k.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <h4>Where I have done this</h4>
      <p class="rd-d-ev">${esc(k.evidence)}</p>
      <p class="rd-d-tools">${k.tools.map((t) => `<span>${esc(t)}</span>`).join('')}</p>
      <button type="button" class="rd-ask" data-rd-ask="${esc(k.ask)}">Ask Analyst Octo about ${esc(k.ask)}</button>`;
    }
    function decide(a) {
        const e = events.find((x) => x.id === selected);
        if (!e || e.call)
            return;
        const k = kindOf(e.type), now = performance.now();
        const verdict = a === k.best ? 'best' : a === k.ok ? 'ok' : 'miss';
        const ms = now - (e.selAt ?? now);
        e.call = { action: a, verdict, ms, beat: now < e.doneAt };
        score.calls++;
        score.ms += ms;
        if (verdict === 'best')
            score.best++;
        else if (verdict === 'ok')
            score.ok++;
        drawScore();
        lastSel = -1;
        draw();
        detail.querySelector('.rd-verdict')?.focus?.();
    }
    let lastSel = -1, lastSt = '';
    function draw() {
        const list = drawMap();
        drawFeed(list);
        const e = events.find((x) => x.id === selected);
        const st = e ? statusOf(e) : '';
        // Redraw the panel only when it changes, so buttons do not jump under the cursor.
        if (selected !== lastSel || st !== lastSt) {
            drawDetail();
            lastSel = selected;
            lastSt = st;
        }
    }
    function select(id) {
        selected = selected === id ? 0 : id;
        const e = events.find((x) => x.id === selected);
        if (e && e.selAt == null)
            e.selAt = performance.now();
        draw();
        if (selected && matchMedia('(max-width: 900px)').matches)
            detail.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'nearest' });
    }
    // Seed: a screen's worth of history at different stages.
    for (let i = 0; i < 18; i++)
        spawn(Math.max(400, 52000 - i * 2900 - rnd() * 1500));
    events.sort((a, b) => b.born - a.born);
    drawScore();
    draw();
    root.addEventListener('click', (ev) => {
        const t = ev.target;
        const chip = t.closest('[data-kind]');
        if (chip) {
            const id = chip.dataset.kind;
            if (active.has(id))
                active.delete(id);
            else
                active.add(id);
            chip.setAttribute('aria-pressed', String(active.has(id)));
            draw();
            return;
        }
        if (t.closest('[data-rd-close]')) {
            selected = 0;
            draw();
            return;
        }
        if (t.closest('[data-rd-start]')) {
            const first = events.filter(matches).filter((x) => !x.call).sort((a, b) => b.id - a.id)[0];
            if (first)
                select(first.id);
            return;
        }
        const act = t.closest('[data-rd-act]');
        if (act) {
            decide(act.dataset.rdAct);
            return;
        }
        const ask = t.closest('[data-rd-ask]');
        if (ask) {
            dispatchEvent(new CustomEvent('kv:ask', { detail: { q: ask.dataset.rdAsk } }));
            return;
        }
        const map = t.closest('.rd-map');
        if (map && isMini()) { // fingers are bigger than dots: take the nearest threat
            const m = map.getScreenCTM();
            const near = events.filter(matches).map((e) => ({ e, d: Math.hypot(e.x * m.a + m.e - ev.clientX, e.y * m.d + m.f - ev.clientY) })).sort((a, b) => a.d - b.d)[0];
            if (near && near.d < 30)
                select(near.e.id);
            return;
        }
        const evEl = t.closest('[data-ev]');
        if (evEl)
            select(Number(evEl.getAttribute('data-ev')));
    });
    // A new batch every 12 s while the radar is on screen; animations pause when it is not.
    let on = false, timer = 0, inView = false;
    const tick = () => {
        countdown--;
        if (countdown <= 0) {
            countdown = BATCH;
            const n = 1 + Math.floor(rnd() * 3);
            for (let i = 0; i < n; i++)
                spawn();
            lastFetch = new Date();
        }
        nextEl.textContent = `new ones in ${countdown}s`;
        draw();
    };
    const start = () => { if (!on && !document.hidden) {
        on = true;
        timer = window.setInterval(tick, 1000);
        if (!reduced())
            svg.unpauseAnimations?.();
        root.classList.remove('is-paused');
    } };
    const stop = () => { on = false; clearInterval(timer); svg.pauseAnimations?.(); root.classList.add('is-paused'); };
    nextEl.textContent = `new ones in ${countdown}s`;
    if (reduced())
        svg.pauseAnimations?.();
    new IntersectionObserver((en) => { inView = en[0].isIntersecting; if (inView)
        start();
    else
        stop(); }, { threshold: 0.1 }).observe(root);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : inView && start()));
}
