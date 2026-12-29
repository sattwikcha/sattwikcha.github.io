// The SecOps logo: scrambled characters decrypt into the name, then the O opens as an eye,
// blinks twice and keeps watching the cursor. The finished logo is in the HTML, so it needs no script.
const GLYPHS = '#$?!<>/=+*01';
const EYE = 3; // position of the O
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
export async function initLogo() {
    const root = document.querySelector('[data-logo]');
    if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
    const cells = [...root.children];
    const letters = cells.map((c, i) => (i === EYE ? '' : c.textContent));
    const eye = cells[EYE], code = eye.querySelector('b'), pupil = eye.querySelector('.lm-pupil');
    let ready = false;
    const blink = async () => { eye.classList.remove('open'); await wait(110); eye.classList.add('open'); };
    const show = (n) => cells.forEach((c, i) => {
        const done = i < n;
        c.classList.toggle('lm-x', !done);
        if (i === EYE) {
            eye.classList.toggle('on', done);
            if (!done)
                code.textContent = glyph();
        }
        else
            c.textContent = done ? letters[i] : glyph();
    });
    const idle = () => setTimeout(async () => { if (!document.hidden)
        await blink(); idle(); }, 2600 + Math.random() * 2600);
    addEventListener('pointermove', (e) => {
        const r = eye.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        const d = Math.hypot(x, y) || 1, k = Math.min(5, d / 14);
        pupil.style.transform = `translate(${((x / d) * k).toFixed(2)}px, ${((y / d) * k).toFixed(2)}px)`;
    }, { passive: true });
    root.parentElement.addEventListener('pointerenter', () => { if (ready)
        blink(); });
    // Fix each cell's width first, so nothing moves while the characters change.
    try {
        await document.fonts.load("800 23px 'Source Sans 3'");
    }
    catch { /* use the fallback font */ }
    cells.forEach((c, i) => { if (i !== EYE)
        c.style.width = `${c.getBoundingClientRect().width}px`; });
    eye.classList.remove('open');
    for (let f = 0; f <= 30; f++) {
        show(f < 8 ? 0 : Math.floor((f - 6) / 4));
        await wait(55);
    }
    show(cells.length);
    await wait(320);
    eye.classList.add('open');
    await wait(520);
    await blink();
    await wait(170);
    await blink();
    ready = true;
    idle();
}
