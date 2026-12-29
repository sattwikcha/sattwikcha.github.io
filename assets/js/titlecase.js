// Title Case for headings, tabs and labels ("Threat radar" -> "Threat Radar").
// Used at build time on the pre-rendered HTML and at run time on content drawn later.
const MINOR = new Set(['a', 'an', 'the', 'and', 'or', 'but', 'nor', 'for', 'of', 'on', 'in', 'to', 'at', 'by', 'as', 'vs', 'via', 'per', 'with', 'from', 'into']);
/** Elements whose text is title-cased. */
export const TITLE_SEL = [
    'h2', 'h3', 'h4', 'dt', '.lt-t', '.pj-kind', '.pj-status', '.legend li', '.g-heads text', 'thead th', '.rd-chip', '.rd-live', '.rd-play', '.ring > span', '.filter', '.m-pill',
].join(',');
/** Text that keeps its own casing: alert and email subjects, job titles, sub-labels. */
export const KEEP_SEL = '.inc-h, .mail-subj, .log-title, .m-empn, .lt-s, .insight-title, .rd-ev-title';
function capWord(w, force) {
    if (!w)
        return w;
    // Leave acronyms, product names and anything already mixed-case alone (SOC, KQL, DocUtils, iOS).
    if (/[A-Z]/.test(w.slice(1)) || /^[a-z]+[A-Z]/.test(w))
        return w;
    const lower = w.toLowerCase();
    if (!force && MINOR.has(lower))
        return lower;
    return w.charAt(0).toUpperCase() + w.slice(1);
}
export function titleCase(s) {
    const parts = s.split(/(\s+)/);
    const words = parts.map((p, i) => ({ p, i })).filter((x) => /\S/.test(x.p));
    const firstI = words[0]?.i ?? -1;
    const lastI = words[words.length - 1]?.i ?? -1;
    let afterColon = false;
    return parts.map((p, i) => {
        if (!/\S/.test(p))
            return p;
        const force = i === firstI || i === lastI || afterColon;
        afterColon = /[:—–]$/.test(p);
        // Keep leading punctuation (quotes, brackets) and handle hyphenated words piece by piece.
        if (/^&[#a-z0-9]+;$/i.test(p))
            return p; // an HTML entity such as &amp;
        const m = p.match(/^([^\p{L}\p{N}]*)(.*)$/u);
        const body = m[2].split('-').map((seg, k) => capWord(seg, k === 0 ? force : false)).join('-');
        return m[1] + body;
    }).join('');
}
/** Title-case matching elements under `root` (text nodes only, so markup and links survive). */
export function applyTitleCase(root) {
    const els = [];
    if (root instanceof Element && root.matches(TITLE_SEL))
        els.push(root);
    root.querySelectorAll(TITLE_SEL).forEach((e) => els.push(e));
    for (const el of els) {
        if (el.closest(KEEP_SEL))
            continue;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            if (n.parentElement?.closest(KEEP_SEL))
                continue;
            const t = n.textContent ?? '';
            const next = titleCase(t);
            if (next !== t)
                n.textContent = next;
        }
    }
}
/** Keep content drawn after load (lab, radar, insight panel) in Title Case too. */
export function watchTitleCase() {
    applyTitleCase(document);
    new MutationObserver((recs) => {
        for (const r of recs)
            r.addedNodes.forEach((n) => {
                if (n instanceof Element)
                    applyTitleCase(n);
                else if (n.nodeType === 3 && n.parentElement?.closest(TITLE_SEL))
                    applyTitleCase(n.parentElement.closest(TITLE_SEL));
            });
    }).observe(document.body, { childList: true, subtree: true });
}
/* ---- Build time: the same rules on an HTML string (no DOM in Node) ---- */
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const TITLE_TAGS = new Set(['h2', 'h3', 'h4', 'dt']);
const TITLE_CLS = ['lt-t', 'pj-kind', 'pj-status', 'rd-chip', 'rd-live', 'rd-play', 'filter', 'm-pill'];
const KEEP_CLS = ['inc-h', 'mail-subj', 'log-title', 'm-empn', 'lt-s', 'rd-ev-title', 'f-n'];
export function titleCaseHtml(html) {
    const stack = [];
    return html.replace(/<!--[\s\S]*?-->|<\/?[a-zA-Z][^>]*>|[^<]+/g, (tok) => {
        if (tok.startsWith('<!--'))
            return tok;
        if (tok.startsWith('</')) {
            const tag = tok.slice(2, -1).trim().toLowerCase();
            const i = stack.map((o) => o.tag).lastIndexOf(tag);
            if (i >= 0)
                stack.length = i;
            return tok;
        }
        if (tok.startsWith('<')) {
            const tag = tok.match(/^<([a-zA-Z0-9-]+)/)[1].toLowerCase();
            if (VOID.has(tag) || tok.endsWith('/>'))
                return tok;
            const cls = (tok.match(/\sclass="([^"]*)"/)?.[1] ?? '').split(/\s+/).filter(Boolean);
            const has = (c) => stack.some((o) => o.cls.includes(c));
            const title = TITLE_TAGS.has(tag) || cls.some((c) => TITLE_CLS.includes(c))
                || (tag === 'span' && stack[stack.length - 1]?.cls.includes('ring')) || (tag === 'li' && has('legend')) || (tag === 'text' && has('g-heads')) || (tag === 'th' && stack.some((o) => o.tag === 'thead'));
            stack.push({ tag, cls, title, keep: cls.some((c) => KEEP_CLS.includes(c)) });
            return tok;
        }
        if (tag_in(stack, 'script') || tag_in(stack, 'style'))
            return tok;
        if (stack.some((o) => o.keep) || !stack.some((o) => o.title))
            return tok;
        return titleCase(tok);
    });
}
const tag_in = (st, t) => st.some((o) => o.tag === t);
