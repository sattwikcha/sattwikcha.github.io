import { botSvg } from '../mascot/bot.js?v=8b163fb5';
import { person } from '../data/cv.js?v=8b163fb5';
import { answer, looksLikeJD } from './engine.js?v=8b163fb5';
import { suggestions } from './kb.js?v=8b163fb5';
import { matchJD, reportToText } from './jd.js?v=8b163fb5';
import { startTour } from './tour.js?v=8b163fb5';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const MIC = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
const SEND = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M3.5 10 16.5 4l-4 12.5-2.6-5.2Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
const AVATAR = `<span class="bot-chip" data-emotion="happy">${botSvg('', 36)}</span>`;
const SRClass = window.SpeechRecognition
    || window.webkitSpeechRecognition;
export const JD_LINE = 'Here is the match report.';
let panel = null;
let mascot;
let mode = 'ask';
let greeted = false;
export function openChat(m, startMode) {
    mascot = m;
    if (!panel)
        build();
    panel.hidden = false;
    m.chatOpen = true;
    m.root.dataset.asked = 'true';
    try {
        localStorage.setItem('kv-asked', '1');
    }
    catch { /* ignore */ }
    m.hideBubble();
    m.setAskExpanded(true);
    m.emote('happy', 1200);
    if (!greeted) {
        greeted = true;
        bot({ id: 'hello', fixed: false, text: 'Hi, I’m Analyst Octo, Sattwik’s AI twin. I answer only from my CV, right here in your browser. Ask me anything, or switch to “Match a job” and paste a job description.', emotion: 'excited' }, false);
    }
    setMode(startMode || mode);
}
function closeChat() {
    if (!panel)
        return;
    panel.hidden = true;
    mascot.chatOpen = false;
    mascot.hold(null);
    mascot.setAskExpanded(false);
    mascot.root.querySelector('.kv-ask')?.focus();
}
function build() {
    panel = document.createElement('section');
    panel.className = 'kv-chat';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'kv-chat-title');
    panel.hidden = true;
    panel.innerHTML = `
    <div class="kv-chat-head">
      ${AVATAR}
      <div><div class="kv-chat-title" id="kv-chat-title">Analyst Octo <span class="ai-tag">AI</span></div><div class="kv-chat-sub"><span class="kv-online" aria-hidden="true"></span>AI twin · answers from the CV only</div></div>
      <span class="kv-spacer"></span>
      <button type="button" class="kv-chip-btn" data-tour>Tour</button>
      <button type="button" class="kv-chat-close" aria-label="Close chat">✕</button>
    </div>
    <div class="kv-modes" role="tablist" aria-label="Chat mode">
      <button role="tab" type="button" data-mode="ask" aria-selected="true">Ask a question</button>
      <button role="tab" type="button" data-mode="jd" aria-selected="false">Match a job</button>
    </div>
    <div class="kv-log" role="log" aria-live="polite" aria-label="Conversation" tabindex="0"></div>
    <div class="kv-suggest" aria-label="Suggested questions">${suggestions.map((s) => `<button type="button">${esc(s)}</button>`).join('')}</div>
    <form class="kv-form" autocomplete="off">
      <label class="vh" for="kv-input">Your question</label>
      <textarea id="kv-input" class="kv-input" rows="1" placeholder="Ask me about my work…"></textarea>
      <button type="button" class="kv-mic" aria-label="Ask by voice" aria-pressed="false" hidden>${MIC}</button>
      <button type="submit" class="kv-send" aria-label="Send">${SEND}</button>
    </form>`;
    document.body.append(panel);
    const input = panel.querySelector('.kv-input');
    const form = panel.querySelector('.kv-form');
    panel.querySelector('.kv-chat-close').addEventListener('click', closeChat);
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') {
        e.stopPropagation();
        closeChat();
    } });
    panel.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
    panel.querySelector('[data-tour]').addEventListener('click', () => { closeChat(); startTour(mascot); });
    panel.querySelectorAll('.kv-suggest button').forEach((b) => b.addEventListener('click', () => {
        const q = b.textContent;
        if (/job description/i.test(q)) {
            setMode('jd');
            return;
        }
        send(q);
    }));
    form.addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && mode === 'ask') {
            e.preventDefault();
            submit();
        }
    });
    input.addEventListener('input', () => {
        if (mode === 'ask') {
            input.style.height = 'auto';
            input.style.height = `${Math.min(140, input.scrollHeight)}px`;
        }
        mascot.emote('listening', 900);
    });
    function submit() {
        const v = input.value.trim();
        if (!v) {
            input.focus();
            return;
        }
        input.value = '';
        if (mode === 'ask')
            input.style.height = '';
        if (mode === 'jd' || looksLikeJD(v))
            runJD(v);
        else
            send(v);
    }
    // Voice input via browser speech recognition, only where supported.
    const mic = panel.querySelector('.kv-mic');
    if (SRClass) {
        mic.hidden = false;
        let rec = null;
        mic.addEventListener('click', () => {
            if (rec) {
                rec.stop();
                return;
            }
            rec = new SRClass();
            rec.lang = 'en-IN';
            rec.interimResults = true;
            rec.continuous = false;
            let finalText = '';
            mic.setAttribute('aria-pressed', 'true');
            mic.setAttribute('aria-label', 'Stop listening');
            mascot.hold('listening');
            rec.onresult = (e) => {
                let txt = '';
                for (let i = 0; i < e.results.length; i++) {
                    txt += e.results[i][0].transcript;
                    if (e.results[i].isFinal)
                        finalText = txt;
                }
                input.value = txt;
            };
            rec.onerror = () => { };
            rec.onend = () => {
                mic.setAttribute('aria-pressed', 'false');
                mic.setAttribute('aria-label', 'Ask by voice');
                mascot.hold(null);
                rec = null;
                const q = (finalText || input.value).trim();
                if (q) {
                    input.value = '';
                    send(q);
                }
            };
            try {
                rec.start();
            }
            catch {
                rec.onend?.();
            }
        });
    }
}
function setMode(m) {
    mode = m;
    const p = panel;
    p.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.mode === m)));
    const input = p.querySelector('.kv-input');
    p.querySelector('.kv-suggest').hidden = m === 'jd';
    p.querySelector('.kv-form').classList.toggle('kv-jd', m === 'jd');
    input.style.height = '';
    input.rows = m === 'jd' ? 6 : 1;
    input.placeholder = m === 'jd' ? 'Paste the job description here, then select Send' : 'Ask me about my work…';
    p.querySelector('label[for="kv-input"]').textContent = m === 'jd' ? 'Job description' : 'Your question';
    if (m === 'jd')
        mascot.emote('thinking', 1200);
    input.focus();
}
function log() { return panel.querySelector('.kv-log'); }
function scrollLog() { const l = log(); l.scrollTo({ top: l.scrollHeight, behavior: reduced() ? 'auto' : 'smooth' }); }
function user(text) {
    const d = document.createElement('div');
    d.className = 'kv-msg kv-msg-user';
    d.textContent = text.length > 280 ? `${text.slice(0, 280)}…` : text;
    log().append(d);
    scrollLog();
}
function typing() {
    const d = document.createElement('div');
    d.className = 'kv-msg kv-msg-bot';
    d.innerHTML = '<span class="kv-typing" aria-label="Analyst Octo is typing"><i></i><i></i><i></i></span>';
    log().append(d);
    scrollLog();
    return d;
}
function actionButton(r) {
    if (r.action === 'cv')
        return `<div class="kv-report-actions"><a class="kv-primary" href="${person.cv}" download>Download CV</a></div>`;
    if (r.action === 'contact')
        return `<div class="kv-report-actions"><button type="button" class="kv-primary" data-act="contact">Go to the contact form</button><a href="${person.linkedin}" target="_blank" rel="noopener">LinkedIn</a></div>`;
    return '';
}
function bot(r, speak = true, target) {
    const d = target || document.createElement('div');
    d.className = 'kv-msg kv-msg-bot';
    d.dataset.reply = r.id;
    d.innerHTML = `<p>${esc(r.text)}</p>${r.bullets ? `<ul>${r.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}${actionButton(r)}`;
    if (!target)
        log().append(d);
    d.querySelector('[data-act="contact"]')?.addEventListener('click', () => {
        closeChat();
        document.getElementById('contact')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' });
        setTimeout(() => document.getElementById('c-name')?.focus({ preventScroll: true }), reduced() ? 0 : 600);
    });
    scrollLog();
    mascot.hold(null);
    mascot.emote(r.emotion, 2600);
    mascot.talk(r.text);
}
function send(q) {
    user(q);
    const t = typing();
    mascot.hold('thinking');
    const r = answer(q);
    setTimeout(() => {
        bot(r, true, t);
        if (r.action === 'tour')
            setTimeout(() => { closeChat(); startTour(mascot); }, 700);
        if (r.action === 'jd')
            setMode('jd');
        if (r.action === 'glance')
            document.getElementById('glance')?.showModal();
    }, reduced() ? 0 : 450 + Math.random() * 300);
}
const markSym = { ok: '✓', mid: '~', no: '✗' };
const markCls = { ok: 'kv-ok', mid: 'kv-mid', no: 'kv-no' };
const markSr = { ok: 'Match', mid: 'Partial', no: 'Gap' };
function runJD(text) {
    user(text);
    if (text.length < 60) {
        bot({ id: 'jd-short', fixed: false, text: 'That looks too short to be a job description. Paste the full text, including responsibilities and requirements.', emotion: 'thinking' }, false);
        return;
    }
    const t = typing();
    mascot.hold('thinking');
    const r = matchJD(text);
    panel.querySelector('.kv-input').rows = 2;
    setTimeout(() => {
        t.className = 'kv-msg kv-msg-bot kv-report';
        t.dataset.reply = 'jd-report';
        t.style.maxWidth = '100%';
        t.innerHTML = renderReport(r);
        t.querySelector('[data-send-role]').addEventListener('click', () => {
            const subject = `A role for you${r.title ? `: ${r.title}` : ''} (${r.pct}% match on your site)`;
            const body = `Hi Sattwik,\n\nI'd like to talk to you about this role.\n\n--- Match report from your site ---\n${reportToText(r)}\n\n--- Job description ---\n${text.slice(0, 1400)}${text.length > 1400 ? '\n[…]' : ''}\n`;
            window.location.href = `mailto:${person.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
            mascot.emote('love', 2500);
        });
        scrollLog();
        mascot.hold(null);
        mascot.emote(r.pct >= 70 ? 'excited' : r.pct >= 50 ? 'happy' : 'sad', 3000);
    }, reduced() ? 0 : 700);
}
function row(c) {
    return `<li><span class="${markCls[c.mark]}" aria-hidden="true">${markSym[c.mark]}</span><span><span class="vh">${markSr[c.mark]}: </span><strong>${esc(c.label)}</strong>. ${esc(c.note)}</span></li>`;
}
function renderReport(r) {
    const top = [r.role, r.years, r.location, r.notice].filter(Boolean);
    return `<div class="kv-report">
    <p><strong>Match report${r.title ? `: ${esc(r.title)}` : ''}</strong></p>
    <div class="kv-score"><span class="kv-score-num" data-pct="${r.pct}">${r.pct}%</span>
      <span class="kv-meter" role="img" aria-label="${r.pct} percent match"><span style="width:${r.pct}%"></span></span></div>
    <p>${esc(r.verdict)}.${r.skills.length ? ` ${r.skills.filter((s) => s.mark === 'ok').length} of ${r.skills.length} requirements fully matched.` : ' No specific tools found in the text.'}</p>
    <ul class="kv-checks">${top.map(row).join('')}</ul>
    ${r.skills.length ? `<p><strong>Skills and requirements</strong></p><ul class="kv-checks">${r.skills.map(row).join('')}</ul>` : ''}
    <p style="font-size:.78rem;color:var(--ink-2)">Scored only against facts on his CV. ✓ match, ~ partial, ✗ not on his CV.</p>
    <div class="kv-report-actions">
      <button type="button" class="kv-primary" data-send-role>Send this role to Sattwik</button>
      <a href="${person.cv}" download>Download CV</a>
    </div>
  </div>`;
}
