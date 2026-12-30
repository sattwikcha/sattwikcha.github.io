import { botSvg } from './bot.js?v=8b163fb5';
import { readPalette } from './face.js?v=8b163fb5';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = {
    get(k) { try {
        return localStorage.getItem(k);
    }
    catch {
        return null;
    } },
    set(k, v) { try {
        localStorage.setItem(k, v);
    }
    catch { /* ignore */ } },
};
const sectionLines = {
    radar: { text: 'A simulated threat feed. Select a blip to see my playbook.', emotion: 'excited' },
    about: { text: 'Every alert has an owner and a clock. That is how I work.', emotion: 'happy' },
    experience: { text: 'Three roles: 24/7 SOC analyst to leading security operations.', emotion: 'excited' },
    projects: { text: 'DocUtils is live at PB Pay, and SandFort won a Jury Award!', emotion: 'excited' },
    credentials: { text: 'Awards, certifications, audits and education.', emotion: 'happy' },
    skills: { text: 'Select any box on the map to see what it links to.', emotion: 'happy' },
    lab: { text: 'Try querying my CV. KQL, of course.', emotion: 'love' },
    contact: { text: 'Email or call me directly. Both are right here.', emotion: 'happy' },
};
/** Analyst Octo, the SVG mascot: gaze, blink and float come from CSS variables; mood from data-emotion. */
class BotRenderer {
    constructor(root) {
        this.root = root;
        this.mode = 'pixel';
    }
    apply(p, face, _dirty) {
        const s = this.root.style;
        s.setProperty('--kv-bob', `${p.bob.toFixed(1)}px`);
        s.setProperty('--kv-roll', `${(p.roll / 3).toFixed(1)}deg`);
        s.setProperty('--kv-lx', `${(face.lookX * 5).toFixed(1)}px`);
        s.setProperty('--kv-ly', `${(face.lookY * 3).toFixed(1)}px`);
        s.setProperty('--kv-blink', face.blink.toFixed(2));
    }
    onTheme(_p) { }
    destroy() { }
}
export class Mascot {
    constructor(root) {
        this.base = 'neutral';
        this.temp = null;
        this.sticky = null;
        this.blink = 0;
        this.nextBlink = 0;
        this.blinkStart = -1;
        this.lastActive = performance.now();
        this.sleeping = false;
        this.target = { x: 0, y: 0 };
        this.pose = { yaw: 0, pitch: 0, vy: 0, vp: 0, lx: 0, ly: 0, vlx: 0, vly: 0 };
        this.mouth = 0;
        this.raf = 0;
        this.lastFrame = 0;
        this.faceKey = '';
        this.pokes = [];
        this.bubbleTimer = 0;
        this.seen = new Set();
        this.hasPointer = false;
        this.suppressScrollReactions = false;
        this.chatOpen = false;
        this.t0 = performance.now();
        this.talkTimer = 0;
        this.root = root;
        this.build();
        this.renderer = new BotRenderer(root);
        this.root.dataset.mode = 'bot';
        this.bind();
        this.scheduleBlink(performance.now());
        this.start();
        this.observeSections();
    }
    build() {
        this.root.innerHTML = `
      <div class="kv-bubble" role="status" aria-live="polite" hidden></div>
      <div class="kv-dock">
        <button type="button" class="kv-ask kv-fab" aria-haspopup="dialog" aria-expanded="false" aria-label="Ask Analyst Octo, Sattwik’s AI twin">
          <span class="kv-figure" aria-hidden="true">${botSvg('kv-bot', 46)}</span>
          <span class="kv-fab-tip" aria-hidden="true">Ask Analyst Octo</span>
        </button>
      </div>`;
        this.stage = this.root.querySelector('.kv-ask');
        this.bubble = this.root.querySelector('.kv-bubble');
        this.figure = this.root.querySelector('.kv-figure');
    }
    bind() {
        const wake = () => {
            this.lastActive = performance.now();
            if (this.sleeping) {
                this.sleeping = false;
                this.emote('happy', 1200);
            }
        };
        addEventListener('pointermove', (e) => { this.hasPointer = true; this.target.x = e.clientX; this.target.y = e.clientY; wake(); }, { passive: true });
        addEventListener('pointerdown', (e) => { this.target.x = e.clientX; this.target.y = e.clientY; wake(); }, { passive: true });
        addEventListener('keydown', wake);
        addEventListener('scroll', wake, { passive: true });
        addEventListener('touchstart', wake, { passive: true });
        document.addEventListener('visibilitychange', () => (document.hidden ? this.stop() : this.start()));
        addEventListener('themechange', () => { this.renderer.onTheme(readPalette()); this.faceKey = ''; });
        addEventListener('kv:emote', (e) => {
            const d = e.detail || {};
            this.emote(d.emotion, d.ms ?? 1600);
            if (d.say && !this.chatOpen)
                this.say(d.say, { ms: 4000 });
        });
        this.root.querySelector('.kv-ask').addEventListener('click', () => this.openChat());
        // Ticklish: rub the cursor over him and he giggles.
        let rub = 0, rubT = 0, lastPoke = 0;
        this.root.querySelector('.kv-ask').addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse')
                return;
            const now = performance.now();
            if (now - rubT > 600)
                rub = 0;
            rubT = now;
            rub++;
            if (rub > 14 && now - lastPoke > 1200) {
                rub = 0;
                lastPoke = now;
                this.poke();
            }
        });
    }
    async openChat(mode) {
        const m = await import('../chat/chat.js?v=8b163fb5');
        m.openChat(this, mode);
    }
    setAskExpanded(open) { this.root.querySelector('.kv-ask').setAttribute('aria-expanded', String(open)); }
    setHidden(h, persist = true) {
        this.root.dataset.hidden = String(h);
        if (persist)
            store.set('kv-hidden', h ? '1' : '0');
        if (h) {
            this.hideBubble();
            this.stop();
        }
        else {
            this.start();
        }
    }
    get hidden() { return this.root.dataset.hidden === 'true'; }
    poke() {
        const now = performance.now();
        this.pokes = this.pokes.filter((t) => now - t < 4000);
        this.pokes.push(now);
        const n = this.pokes.length;
        this.lastActive = now;
        this.sleeping = false;
        if (n >= 5) {
            this.emote('grumpy', 2600);
            this.say(n >= 7 ? 'Hmph. I’m ignoring you now.' : 'Hey! That’s enough poking.', { ms: 2600 });
        }
        else if (n === 4) {
            this.emote('laughing', 1400);
            this.say('Okay, okay, that tickles!', { ms: 1800 });
        }
        else {
            this.emote('laughing', 1100);
            this.say(['Hee hee!', 'Ha! That tickles.', 'Hehe, hello!'][n - 1], { ms: 1500 });
        }
        this.root.dataset.pokes = String(n);
    }
    emote(e, ms = 1600) {
        if (!e)
            return;
        this.temp = { e, until: performance.now() + ms };
        this.lastActive = performance.now();
        this.sleeping = false;
    }
    hold(e) { this.sticky = e; }
    setMouth(v) { this.mouth = v; }
    /** Pulses the AI ring for roughly as long as a line would take to read aloud. */
    talk(text) {
        clearTimeout(this.talkTimer);
        this.root.classList.add('kv-talking');
        this.talkTimer = window.setTimeout(() => this.root.classList.remove('kv-talking'), Math.min(3200, 500 + text.length * 28));
    }
    say(text, opts = {}) {
        if (this.hidden)
            return;
        clearTimeout(this.bubbleTimer);
        const b = this.bubble;
        b.innerHTML = '';
        if (opts.step) {
            const s = document.createElement('p');
            s.className = 'kv-tour-step';
            s.textContent = opts.step;
            b.append(s);
        }
        const p = document.createElement('p');
        p.textContent = text;
        b.append(p);
        this.talk(text);
        if (opts.actions?.length) {
            const row = document.createElement('div');
            row.className = 'kv-bubble-actions';
            opts.actions.forEach((a) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.textContent = a.label;
                if (a.primary)
                    btn.className = 'kv-primary';
                btn.addEventListener('click', a.onClick);
                row.append(btn);
            });
            b.append(row);
        }
        b.hidden = false;
        if (opts.ms)
            this.bubbleTimer = window.setTimeout(() => this.hideBubble(), opts.ms);
    }
    hideBubble() { clearTimeout(this.bubbleTimer); this.bubble.hidden = true; }
    observeSections() {
        const io = new IntersectionObserver((entries) => {
            for (const en of entries) {
                if (!en.isIntersecting)
                    continue;
                const id = en.target.id;
                if (this.seen.has(id) || !sectionLines[id])
                    continue;
                if (this.suppressScrollReactions || this.chatOpen || this.hidden)
                    continue;
                this.seen.add(id);
                const l = sectionLines[id];
                this.emote(l.emotion, 2200);
                // On phones a bubble would cover what the visitor is reading, so Kavach only reacts.
                this.root.dataset.reacted = [...this.seen].join(',');
            }
        }, { threshold: 0.35 });
        document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));
    }
    scheduleBlink(now) { this.nextBlink = now + 2200 + Math.random() * 3200; }
    get emotion() {
        const now = performance.now();
        if (this.temp && now < this.temp.until)
            return this.temp.e;
        this.temp = null;
        if (this.sticky)
            return this.sticky;
        if (this.sleeping)
            return 'sleeping';
        return this.base;
    }
    start() {
        if (this.raf || this.hidden || document.hidden)
            return;
        this.lastFrame = 0;
        const loop = (now) => {
            this.raf = requestAnimationFrame(loop);
            if (now - this.lastFrame < 32)
                return; // ~30 fps cap
            const dt = Math.min(0.05, this.lastFrame ? (now - this.lastFrame) / 1000 : 1 / 30);
            this.lastFrame = now;
            this.tick(now, dt);
        };
        this.raf = requestAnimationFrame(loop);
    }
    stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
    tick(now, dt) {
        const t = (now - this.t0) / 1000;
        // Doze after 25 s with no activity
        if (!this.sleeping && !this.chatOpen && !this.sticky && now - this.lastActive > 120000) {
            this.sleeping = true;
            this.hideBubble();
        }
        const emo = this.emotion;
        this.root.dataset.emotion = emo;
        const r = this.stage.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height * 0.4;
        let dx, dy;
        if (this.hasPointer) {
            dx = (this.target.x - cx) / Math.max(240, innerWidth * 0.35);
            dy = (this.target.y - cy) / Math.max(240, innerHeight * 0.4);
        }
        else {
            dx = Math.sin(t * 0.35) * 0.5 - 0.3;
            dy = Math.sin(t * 0.21) * 0.2 - 0.1;
        }
        dx = Math.max(-1, Math.min(1, dx));
        dy = Math.max(-1, Math.min(1, dy));
        if (emo === 'sleeping') {
            dx = 0;
            dy = 0.35;
        }
        const tYaw = dx * 32, tPitch = -dy * 18;
        const p = this.pose;
        if (reduced()) {
            p.yaw = tYaw;
            p.pitch = tPitch;
            p.lx = dx;
            p.ly = dy;
        }
        else {
            const k = 90, c = 11;
            p.vy += (k * (tYaw - p.yaw) - c * p.vy) * dt;
            p.yaw += p.vy * dt;
            p.vp += (k * (tPitch - p.pitch) - c * p.vp) * dt;
            p.pitch += p.vp * dt;
            const ke = 160, ce = 16;
            p.vlx += (ke * (dx - p.lx) - ce * p.vlx) * dt;
            p.lx += p.vlx * dt;
            p.vly += (ke * (dy - p.ly) - ce * p.vly) * dt;
            p.ly += p.vly * dt;
        }
        if (this.blinkStart < 0 && now > this.nextBlink && emo !== 'sleeping')
            this.blinkStart = now;
        if (this.blinkStart >= 0) {
            const k = (now - this.blinkStart) / 150;
            this.blink = k < 1 ? Math.sin(k * Math.PI) : 0;
            if (k >= 1) {
                this.blinkStart = -1;
                this.scheduleBlink(now);
            }
        }
        const still = reduced();
        const bob = still ? 0 : emo === 'sleeping' ? Math.sin(t * 1.4) * 1.5 : emo === 'excited' || emo === 'laughing' ? -Math.abs(Math.sin(t * 9)) * 6 : Math.sin(t * 2.2) * 2;
        const roll = still ? 0 : emo === 'thinking' ? 8 : emo === 'listening' ? -6 : emo === 'sleeping' ? 10 : emo === 'grumpy' ? Math.sin(t * 18) * 2 : 0;
        const arms = still ? 0 : emo === 'excited' || emo === 'love' ? 40 + Math.sin(t * 10) * 15 : emo === 'laughing' ? 30 : emo === 'sad' ? -10 : Math.sin(t * 2.2) * 4;
        const pose = { yaw: p.yaw, pitch: p.pitch, roll, bob, par: p.yaw * 0.28, arms, ant: still ? 0 : -p.vy * 0.05 + Math.sin(t * 3) * 3 };
        const face = { emotion: emo, blink: this.blink, lookX: p.lx, lookY: p.ly, mouth: this.mouth, t };
        const animated = ['excited', 'love', 'laughing', 'thinking', 'sad', 'listening', 'sleeping', 'grumpy'].includes(emo) || this.mouth > 0.02;
        const key = `${emo}|${this.blink.toFixed(2)}|${p.lx.toFixed(2)}|${p.ly.toFixed(2)}|${this.mouth.toFixed(2)}`;
        const dirty = animated || key !== this.faceKey;
        this.faceKey = key;
        this.renderer.apply(pose, face, dirty);
        this.root.dataset.yaw = p.yaw.toFixed(1);
        this.root.dataset.look = p.lx.toFixed(2);
    }
}
let instance = null;
/** A short hello the first time someone opens the site in this browser session. */
function introOnce(m) {
    let seen = false;
    try {
        seen = sessionStorage.getItem('mrsoc-intro') === '1';
        sessionStorage.setItem('mrsoc-intro', '1');
    }
    catch { /* storage blocked: still greet */ }
    if (seen)
        return;
    window.setTimeout(() => {
        if (document.querySelector('.kv-chat:not([hidden])'))
            return;
        m.emote('happy', 2500);
        if (matchMedia('(max-width: 640px)').matches) { // a full bubble would cover the page on a phone: a short label will do
            m.root.dataset.hello = '';
            const done = () => { delete m.root.dataset.hello; removeEventListener('scroll', done); };
            window.setTimeout(done, 5000);
            addEventListener('scroll', done, { passive: true });
            return;
        }
        m.say('Hi, I’m Analyst Octo, Sattwik’s AI twin. Ask me anything about my work in security operations.', {
            ms: 9000,
            actions: [
                { label: 'Ask me', primary: true, onClick: () => { m.hideBubble(); void m.openChat('ask'); } },
                { label: 'Later', onClick: () => m.hideBubble() },
            ],
        });
    }, 1400);
}
export function initMascot() {
    const root = document.getElementById('kv-root');
    if (!root || instance)
        return instance;
    instance = new Mascot(root);
    window.__kavach = instance;
    instance.root.dataset.asked = store.get('kv-asked') === '1' ? 'true' : 'false';
    window.setTimeout(() => instance?.emote('excited', 1500), 350);
    introOnce(instance);
    return instance;
}
export function getMascot() { return instance; }
