// A tiny KQL-flavoured query engine over the CV. Supports: Table | where | project | take/limit |
// count | sort/order by | summarize count() by Col | search "text" | .show tables
import { person, roles, skills, results, credentials, education, achievements, employerShort } from '../data/cv.js?v=8b163fb5';
export const tables = [
    { name: 'Profile', rows: [{ Name: person.name, Title: person.title, Focus: person.focus, Location: person.location }] },
    { name: 'Experience', rows: roles.map((r) => ({ Company: r.company, Title: r.title, Start: r.start, End: r.end ?? 'present', Location: r.location, InShort: r.inShort })) },
    { name: 'Highlights', rows: roles.flatMap((r) => r.details.map((d) => ({ Company: r.company, Highlight: d }))) },
    { name: 'Skills', rows: skills.filter((s) => !s.chatOnly).map((s) => ({ Skill: s.name, Category: s.category, UsedAt: s.usedAt.map((e) => employerShort[e]).join(', ') || 'Listed skill', Evidence: s.evidence })) },
    { name: 'Results', rows: results.map((r) => ({ Metric: r.label, Before: r.before ?? '', After: r.after, Change: r.kind === 'down' ? 'decrease' : 'increase', Context: r.context })) },
    { name: 'Audits', rows: ['PCI DSS', 'ISO 27001', 'RBI SAR'].map((a) => ({ Audit: a, Company: 'PB Pay', Role: 'Represented the SOC, answering auditor queries on infrastructure security and SOC controls' })) },
    { name: 'Credentials', rows: credentials.map((c) => ({ Name: c.name, Org: c.org, Type: c.type })) },
    { name: 'Education', rows: education.map((e) => ({ Degree: e.degree, School: e.school, Years: e.years })) },
    { name: 'Awards', rows: achievements.map((a) => ({ Award: a.name, Org: a.org, Detail: a.detail })) },
];
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const short = (v) => String(v).replace(/ Pvt\. Ltd\.$/, '');
/** Plain questions, the query each one turns into, and a one-line answer worked out from the rows. */
export const questions = [
    { ask: 'Where have you worked?', q: 'Experience | project Company, Title, Start, End',
        say: (r) => `${plural(r.length, 'role')}, from ${short(r[r.length - 1].Company)} to ${short(r[0].Company)}.` },
    { ask: 'Which tools do you use at PB Pay?', q: 'Skills | where UsedAt has "PB Pay" | project Skill, Category',
        say: (r) => `${plural(r.length, 'tool and skill', 'tools and skills')} used at PB Pay.` },
    { ask: 'How are your skills spread?', q: 'Skills | summarize count() by Category | sort by count_ desc',
        say: (r) => `${r.reduce((n, x) => n + Number(x.count_), 0)} skills across ${plural(r.length, 'area')}. The largest is ${r[0].Category}.` },
    { ask: 'Which audits have you handled?', q: 'Audits | project Audit, Company, Role',
        say: (r) => `${r.map((x) => x.Audit).join(', ').replace(/, ([^,]*)$/, ' and $1')}, representing the SOC each time.` },
    { ask: 'What awards have you won?', q: 'Awards | where Award has "Award"',
        say: (r) => `${plural(r.length, 'award')}, won at ${[...new Set(r.map((x) => x.Org))].join(' and ')}.` },
    { ask: 'Have you worked with sandboxing?', q: 'search "sandbox"',
        say: (r) => `Yes. It comes up ${plural(r.length, 'time')} in my CV.` },
];
function splitPipes(q) {
    const out = [];
    let cur = '', quote = null;
    for (const ch of q) {
        if (quote) {
            cur += ch;
            if (ch === quote)
                quote = null;
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            cur += ch;
            continue;
        }
        if (ch === '|') {
            out.push(cur.trim());
            cur = '';
            continue;
        }
        cur += ch;
    }
    out.push(cur.trim());
    return out.filter(Boolean);
}
const unquote = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');
function colOf(rows, name) {
    const cols = rows.length ? Object.keys(rows[0]) : [];
    const c = cols.find((k) => k.toLowerCase() === name.trim().toLowerCase());
    if (!c)
        throw new Error(`Column '${name.trim()}' not found. Columns: ${cols.join(', ')}`);
    return c;
}
function evalCond(rows, cond) {
    const parts = cond.split(/\s+(and|or)\s+/i);
    const preds = [];
    const ops = [];
    parts.forEach((p, i) => {
        if (i % 2) {
            ops.push(p.toLowerCase());
            return;
        }
        const m = p.match(/^\s*([A-Za-z_]\w*)\s*(==|!=|>=|<=|>|<|=~|!contains|contains_cs|contains|!has|has|startswith|endswith)\s*(.+?)\s*$/i);
        if (!m)
            throw new Error(`Could not read the condition '${p.trim()}'. Try: Column == "value" or Column contains "text".`);
        const col = colOf(rows, m[1]);
        const op = m[2].toLowerCase();
        const raw = unquote(m[3]);
        const num = Number(raw);
        preds.push((r) => {
            const v = r[col];
            const s = String(v).toLowerCase(), x = raw.toLowerCase();
            switch (op) {
                case '==': return String(v) === raw || (typeof v === 'number' && v === num);
                case '=~': return s === x;
                case '!=': return String(v) !== raw;
                case '>': return Number(v) > num;
                case '<': return Number(v) < num;
                case '>=': return Number(v) >= num;
                case '<=': return Number(v) <= num;
                case 'contains': return s.includes(x);
                case 'contains_cs': return String(v).includes(raw);
                case '!contains': return !s.includes(x);
                case 'has': return new RegExp(`(^|[^a-z0-9])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`).test(s);
                case '!has': return !s.includes(x);
                case 'startswith': return s.startsWith(x);
                case 'endswith': return s.endsWith(x);
            }
            return false;
        });
    });
    return (r) => {
        let acc = preds[0](r);
        for (let i = 0; i < ops.length; i++)
            acc = ops[i] === 'and' ? acc && preds[i + 1](r) : acc || preds[i + 1](r);
        return acc;
    };
}
export function run(query) {
    // Strip KQL line comments that start a line or follow whitespace (keeps "https://" intact).
    const q = query.replace(/(^|\s)\/\/.*$/gm, '$1').trim();
    if (!q)
        throw new Error('Type a query, or pick one of the examples.');
    if (/^\.show\s+tables$/i.test(q))
        return { rows: tables.map((t) => ({ TableName: t.name, Rows: t.rows.length, Columns: Object.keys(t.rows[0]).join(', ') })) };
    const segs = splitPipes(q);
    let rows;
    const head = segs[0];
    const search = head.match(/^search\s+(.+)$/i);
    if (search) {
        const term = unquote(search[1]).toLowerCase();
        rows = tables.flatMap((t) => t.rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(term)))
            .map((r) => ({ $table: t.name, Match: Object.values(r).map(String).find((v) => v.toLowerCase().includes(term)) })));
    }
    else {
        const t = tables.find((x) => x.name.toLowerCase() === head.toLowerCase());
        if (!t)
            throw new Error(`Table '${head}' not found. Run .show tables to list them.`);
        rows = t.rows.map((r) => ({ ...r }));
    }
    for (const seg of segs.slice(1)) {
        const [, verb, rest = ''] = seg.match(/^(\w+)\s*(.*)$/s) || [];
        switch ((verb || '').toLowerCase()) {
            case 'where':
                if (!rows.length)
                    break;
                rows = rows.filter(evalCond(rows, rest));
                break;
            case 'project': {
                if (!rows.length)
                    break;
                const cols = rest.split(',').map((c) => colOf(rows, c));
                rows = rows.map((r) => Object.fromEntries(cols.map((c) => [c, r[c]])));
                break;
            }
            case 'take':
            case 'limit': {
                const n = parseInt(rest, 10);
                if (Number.isNaN(n))
                    throw new Error(`${verb} needs a number, like: ${verb} 3`);
                rows = rows.slice(0, n);
                break;
            }
            case 'count':
                rows = [{ Count: rows.length }];
                break;
            case 'sort':
            case 'order': {
                const m = rest.match(/^by\s+(\w+)(?:\s+(asc|desc))?$/i);
                if (!m)
                    throw new Error(`Use: ${verb} by Column desc`);
                if (!rows.length)
                    break;
                const c = colOf(rows, m[1]);
                const dir = (m[2] || 'desc').toLowerCase() === 'asc' ? 1 : -1;
                rows = [...rows].sort((a, b) => (typeof a[c] === 'number' && typeof b[c] === 'number' ? a[c] - b[c] : String(a[c]).localeCompare(String(b[c]))) * dir);
                break;
            }
            case 'summarize': {
                const m = rest.match(/^count\(\)\s+by\s+(\w+)$/i);
                if (!m)
                    throw new Error('Only summarize count() by Column is supported here.');
                if (!rows.length)
                    break;
                const c = colOf(rows, m[1]);
                const agg = new Map();
                rows.forEach((r) => agg.set(String(r[c]), (agg.get(String(r[c])) || 0) + 1));
                rows = [...agg].map(([k, v]) => ({ [c]: k, count_: v }));
                break;
            }
            default: throw new Error(`'${verb || seg}' is not supported here. Try where, project, take, count, sort by or summarize.`);
        }
    }
    return { rows };
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const hl = (q) => esc(q)
    .replace(/(&quot;|")(.*?)\1/g, '<span class="k-str">"$2"</span>')
    .replace(/\b(where|project|take|limit|count|sort|order|by|summarize|search|has|contains|asc|desc)\b/g, '<span class="k-kw">$1</span>')
    .replace(/^(\s*)([A-Z]\w+)/, '$1<span class="k-tbl">$2</span>')
    .replace(/\|/g, '<span class="k-pipe">|</span>');
const PLAY = '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M6 4l10 6-10 6Z" fill="currentColor"/></svg>';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function mount(el) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.innerHTML = `
  <div class="kql kql2 kq">
    <div class="kq-ask">
      <h4 id="kq-h">Pick a question</h4>
      <ol class="kq-list" aria-labelledby="kq-h">${questions.map((x, i) => `<li><button type="button" class="kq-q" data-i="${i}" aria-pressed="false"><span>${esc(x.ask)}</span></button></li>`).join('')}</ol>
    </div>
    <div class="kql-main">
      <form class="kql-editor">
        <div class="kql-bar"><label class="kql-tab" for="kql-q">Query</label><span class="kql-range">Written in KQL, the language of Microsoft Sentinel</span><button class="btn btn-primary kql-run" type="submit" disabled>${PLAY}<span>Run</span></button></div>
        <div class="kql-code"><span class="kql-ln" aria-hidden="true">1</span><div class="kq-edit"><pre class="kq-hl" aria-hidden="true"></pre><textarea id="kql-q" class="kql-input" rows="2" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Pick a question, or write your own"></textarea></div></div>
        <div class="kq-tables"><span id="kq-t">Tables</span><ul aria-labelledby="kq-t">${tables.map((t) => `<li><button type="button" data-t="${esc(t.name)}" aria-label="${esc(t.name)}, ${plural(t.rows.length, 'row')}">${esc(t.name)}</button></li>`).join('')}</ul></div>
      </form>
      <p class="vh" role="status" data-kq-status></p>
      <div class="kql-out" tabindex="0" role="region" aria-label="Query results"></div>
    </div>
  </div>`;
    const ta = el.querySelector('#kql-q');
    const hlBox = el.querySelector('.kq-hl');
    const out = el.querySelector('.kql-out');
    const runBtn = el.querySelector('.kql-run');
    const status = el.querySelector('[data-kq-status]');
    const qBtns = [...el.querySelectorAll('.kq-q')];
    let job = 0; // a newer pick, edit or run cancels an older one
    let ranQuery = '';
    const empty = (msg) => {
        out.className = 'kql-out is-empty';
        out.innerHTML = `<div class="kq-ghost" aria-hidden="true">${'<i></i><i></i><i></i>'.repeat(3)}</div><p class="kq-empty">${msg}</p>`;
    };
    const paint = () => {
        hlBox.innerHTML = hl(ta.value) + '\n';
        ta.style.height = 'auto';
        ta.style.height = `${Math.max(56, ta.scrollHeight)}px`;
        const has = !!ta.value.trim();
        runBtn.disabled = !has;
        runBtn.classList.toggle('is-ready', has && ta.value.trim() !== ranQuery);
        qBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(ta.value.trim() === questions[i].q)));
        if (ranQuery)
            out.classList.toggle('is-stale', ta.value.trim() !== ranQuery);
    };
    const ready = () => { if (!ranQuery)
        empty('Now press <b>Run</b> to see the answer.'); };
    /** Types a query into the editor. It never runs it: that is the visitor's move. */
    const load = async (q) => {
        const mine = ++job;
        out.classList.remove('is-busy');
        if (!calm) {
            const step = Math.max(1, Math.ceil(q.length / 22));
            for (let n = step; n < q.length; n += step) {
                ta.value = q.slice(0, n);
                paint();
                runBtn.classList.remove('is-ready');
                await wait(18);
                if (mine !== job)
                    return;
            }
        }
        ta.value = q;
        paint();
        ready();
        status.textContent = `Query ready: ${q}. Press Run.`;
    };
    const cell = (c, v, max) => c === 'count_'
        ? `<span class="kq-bar"><i style="--w:${Math.round(Number(v) / max * 100)}%"></i><b>${v}</b></span>` : esc(String(v));
    const exec = async () => {
        const q = ta.value.trim();
        if (!q) {
            ta.focus();
            return;
        }
        const mine = ++job;
        ranQuery = q;
        paint();
        if (!calm) {
            out.classList.add('is-busy');
            await wait(420);
            if (mine !== job)
                return;
        }
        try {
            const { rows } = run(q);
            const known = questions.find((x) => x.q === q);
            const say = !rows.length ? 'No results. Try another word or table.' : known ? known.say(rows) : `${plural(rows.length, 'record')} found.`;
            const cols = rows.length ? Object.keys(rows[0]) : [];
            const max = Math.max(1, ...rows.map((r) => Number(r.count_) || 0));
            const name = (c) => ({ count_: 'Skills', $table: 'Found in', UsedAt: 'Used at', InShort: 'In short', TableName: 'Table' }[c] ?? c);
            const head = (c) => (c === 'count_' && !/^skills/i.test(q) ? 'Count' : name(c));
            out.className = `kql-out has-rows${calm ? '' : ' is-new'}`;
            out.innerHTML = `<div class="kq-say"><p>${esc(say)}</p><span>${plural(rows.length, 'record')}</span></div>${rows.length ? `
        <div class="kql-table"><table><thead><tr>${cols.map((c) => `<th scope="col">${esc(head(c))}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((r, i) => `<tr style="--i:${Math.min(i, 12)}">${cols.map((c) => `<td data-l="${esc(head(c))}">${cell(c, r[c], max)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}`;
            out.scrollTop = 0;
            status.textContent = say;
            window.dispatchEvent(new CustomEvent('lab:done', { detail: 'kql' }));
        }
        catch (e) {
            const msg = e.message;
            out.className = 'kql-out';
            out.innerHTML = `<div class="kq-say kq-bad"><p>That query didn’t run</p></div><p class="kql-err">${esc(msg)}</p>`;
            status.textContent = `That query didn’t run. ${msg}`;
        }
        if (matchMedia('(max-width: 900px)').matches)
            out.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    };
    el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); exec(); });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        exec();
    } });
    ta.addEventListener('input', () => { job++; out.classList.remove('is-busy'); paint(); if (ta.value.trim())
        ready(); });
    qBtns.forEach((b, i) => b.addEventListener('click', () => load(questions[i].q)));
    el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => load(`${b.dataset.t} | take 5`)));
    empty('Pick a question to begin. The answer comes from my CV.');
    paint();
}
