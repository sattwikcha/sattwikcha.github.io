import { tourStops } from './kb.js?v=8b163fb5';
let active = false;
export function startTour(m) {
    if (m.hidden)
        m.setHidden(false);
    active = true;
    m.suppressScrollReactions = true;
    let i = 0;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stop = () => {
        active = false;
        m.hideBubble();
        m.suppressScrollReactions = false;
        delete m.root.dataset.tour;
        m.emote('love', 1500);
        m.say('Thanks for the tour! Ask me anything, any time.', { ms: 2600 });
        m.root.querySelector('.kv-ask')?.focus();
    };
    const show = () => {
        if (!active)
            return;
        const s = tourStops[i];
        document.getElementById(s.id)?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        m.root.dataset.tour = s.id;
        m.emote(s.emotion, 2400);
        const last = i === tourStops.length - 1;
        m.say(s.text, {
            step: `Stop ${i + 1} of ${tourStops.length}`,
            actions: [
                { label: last ? 'Finish' : 'Next', primary: true, onClick: () => { if (last)
                        stop();
                    else {
                        i++;
                        show();
                    } } },
                { label: 'Stop', onClick: stop },
            ],
        });
        requestAnimationFrame(() => m.bubble.querySelector('.kv-primary')?.focus({ preventScroll: true }));
    };
    show();
}
export const tourActive = () => active;
