import { skills, notOnCv } from '../data/cv.js?v=8b163fb5';
import { intents, fallback, skillReply, missingReply, unknownReply } from './kb.js?v=8b163fb5';
import { normalize, similarity, COMMON } from './fuzzy.js?v=8b163fb5';
const aliasList = [
    ...skills.flatMap((s) => [s.name, ...s.aliases].map((a) => ({ alias: normalize(a), kind: 'have', name: s.name }))),
    ...notOnCv.flatMap((m) => [m.name, ...m.aliases].map((a) => ({ alias: normalize(a), kind: 'missing', name: m.name }))),
].map((e) => ({ ...e, words: e.alias.split(' ').length }))
    .sort((a, b) => b.alias.length - a.alias.length);
// Vocabulary for per-word typo correction.
const vocab = new Set();
intents.forEach((i) => i.vocab.forEach((v) => vocab.add(normalize(v))));
aliasList.forEach((a) => a.alias.split(' ').forEach((w) => w.length >= 4 && vocab.add(w)));
['experience', 'certification', 'relocation', 'availability', 'education', 'achievements', 'leadership', 'incident', 'response', 'detection',
    'engineering', 'sentinel', 'projects', 'skills', 'awards', 'salary', 'contact', 'download', 'notice', 'manager', 'phishing', 'malware', 'audits'].forEach((w) => vocab.add(w));
const vocabArr = [...vocab];
export function correct(text) {
    return text.split(' ').map((w) => {
        if (w.length < 4 || COMMON.has(w) || vocab.has(w) || /\d/.test(w))
            return w;
        let best = w, bestScore = 0;
        for (const v of vocabArr) {
            const sc = similarity(w, v);
            if (sc > bestScore) {
                bestScore = sc;
                best = v;
            }
        }
        return bestScore >= 0.72 ? best : w;
    }).join(' ');
}
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function findTools(text) {
    const hits = [];
    let rest = ` ${text} `;
    // Exact phrase matches first (longest aliases first), consuming matched text.
    for (const a of aliasList) {
        const re = new RegExp(`(^|[\\s])${escRe(a.alias)}(?=[\\s?.!,]|$)`);
        if (re.test(rest)) {
            if (!hits.some((h) => h.name === a.name))
                hits.push({ kind: a.kind, name: a.name, alias: a.alias });
            rest = rest.replace(re, '$1 ');
        }
    }
    // Fuzzy n-gram matches on what is left (handles "crowd strik", "plawrite", "sentinal").
    const words = rest.trim().split(/\s+/).filter(Boolean);
    for (let n = 3; n >= 1; n--) {
        for (let i = 0; i + n <= words.length; i++) {
            const gram = words.slice(i, i + n);
            if (gram.some((w) => !w))
                continue;
            if (n === 1 && (COMMON.has(gram[0]) || gram[0].length < 4))
                continue;
            const g = gram.join(' ');
            let best = null, bestScore = 0;
            for (const a of aliasList) {
                if (Math.abs(a.words - n) > 1)
                    continue;
                let sc = 0;
                if (n === 1 && a.words === 1)
                    sc = similarity(g, a.alias);
                else if (a.words === n) {
                    const aw = a.alias.split(' ');
                    sc = Math.min(...gram.map((w, k) => similarity(w, aw[k])));
                }
                else {
                    const j1 = gram.join(''), j2 = a.alias.replace(/ /g, '');
                    if (j1.slice(0, 3) === j2.slice(0, 3))
                        sc = similarity(j1, j2);
                }
                if (sc > bestScore) {
                    bestScore = sc;
                    best = a;
                }
            }
            if (best && bestScore >= 0.74 && !hits.some((h) => h.name === best.name)) {
                hits.push({ kind: best.kind, name: best.name, alias: best.alias });
                for (let k = i; k < i + n; k++)
                    words[k] = '';
            }
        }
    }
    return hits;
}
function matchIntent(text) {
    let best = null;
    let bestP = -1;
    for (const it of intents) {
        if (it.patterns.some((re) => re.test(text))) {
            const p = it.priority ?? 0;
            if (p > bestP) {
                best = it;
                bestP = p;
            }
        }
    }
    return best ? { intent: best, priority: bestP } : null;
}
const askAbout = /(?:does he|do you|has he|can he|is he|did he)?\s*(?:know|knows|use|used|uses|have|has|worked (?:with|on|in)|work(?:ed)? with|familiar with|skilled (?:in|at)|good at|proficient (?:in|with)|expert (?:in|at)|exposure to|knowledge of|experience (?:in|with|on|of)|hands on (?:with|in))\s+(.+)$/;
export function looksLikeJD(raw) {
    if (raw.length < 220)
        return false;
    const t = raw.toLowerCase();
    const cues = ['responsibilit', 'requirement', 'qualification', 'experience', 'skills', 'we are looking', 'you will', 'must have', 'nice to have', 'job description', 'role', 'years'];
    return cues.filter((c) => t.includes(c)).length >= 2;
}
export function answer(raw) {
    const norm = normalize(raw);
    if (!norm)
        return { id: 'fallback', fixed: true, ...fallback };
    const text = correct(norm);
    const intent = matchIntent(text);
    if (intent && intent.priority >= 3)
        return { id: intent.intent.id, fixed: true, ...intent.intent.reply };
    const tools = findTools(text);
    if (tools.length === 1) {
        const t = tools[0];
        return t.kind === 'have'
            ? { id: `skill:${t.name}`, fixed: true, text: skillReply(t.name), emotion: 'excited' }
            : { id: `miss:${t.name}`, fixed: true, text: missingReply(t.name), emotion: 'thinking' };
    }
    if (tools.length > 1) {
        const list = tools.slice(0, 5);
        return {
            id: `multi:${list.map((t) => t.name).join('+')}`,
            fixed: false,
            text: 'Here’s what my CV shows:',
            bullets: list.map((t) => (t.kind === 'have'
                ? `✓ ${t.name}: ${skillReply(t.name).replace(/^Yes\. /, '')}`
                : `✗ ${t.name}: not on my CV. Closest I have: ${notOnCv.find((m) => m.name === t.name).closest}.`)),
            emotion: list.every((t) => t.kind === 'have') ? 'excited' : 'thinking',
        };
    }
    if (intent)
        return { id: intent.intent.id, fixed: true, ...intent.intent.reply };
    const m = text.match(askAbout);
    if (m) {
        const term = m[1].replace(/^(a|an|the|any)\s+/, '').replace(/\s*(experience|skills?|tools?)$/, '').trim();
        if (term && term.length <= 40 && !COMMON.has(term)) {
            const display = raw.toLowerCase().includes(term) ? term : m[1];
            return { id: 'unknown', fixed: false, text: unknownReply(display), emotion: 'thinking' };
        }
    }
    const words = text.split(' ');
    if (words.length <= 2 && !words.every((w) => COMMON.has(w))) {
        return { id: 'unknown', fixed: false, text: unknownReply(norm), emotion: 'thinking' };
    }
    return { id: 'fallback', fixed: true, ...fallback };
}
