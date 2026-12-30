// A fictional phishing email with six red flags to find. "Northwind Bank" and all domains are made up.
const names = { sender: 'Look-alike sender', greeting: 'Generic greeting', urgency: 'False urgency', link: 'Disguised link', otp: 'Asks for your OTP', attach: 'Double extension' };
const flags = {
    sender: 'The display name says Northwind Bank, but the address is on a look-alike domain, not the bank’s own.',
    greeting: 'A generic greeting. Your real bank knows your name.',
    urgency: 'Manufactured urgency: a short deadline and a threat of suspension push you to act before thinking.',
    link: 'The button hides its real address: northwlnd-verify.example, with an "l" in place of the "i". Always hover before you click.',
    otp: 'No bank asks you to share an OTP or PIN. This is the real goal of the email.',
    attach: 'A double extension: "Statement.pdf.html" is a web page pretending to be a PDF, a common credential-harvesting trick.',
};
export function mount(el) {
    const found = new Set();
    const keys = Object.keys(flags);
    const total = keys.length;
    el.innerHTML = `<div class="phish ph2">
    <div class="ph-mail">
      <p class="ph-ask">Select anything in this email that looks suspicious.</p>
      <article class="mail" aria-label="Fictional suspicious email">
        <div class="mail-top">
          <span class="mail-av" aria-hidden="true">NB</span>
          <div class="mail-from"><button type="button" class="flag" data-f="sender"><b>Northwind Bank</b> &lt;alerts@northwind-bank-secure.example&gt;</button><span>to me · 09:14</span></div>
        </div>
        <h3 class="mail-subj">Action required: unusual activity on your account</h3>
        <div class="mail-body">
          <p><button type="button" class="flag" data-f="greeting">Dear valued customer,</button></p>
          <p>We noticed a sign-in from a new device. <button type="button" class="flag" data-f="urgency">Verify within 2 hours or your account will be suspended.</button></p>
          <p><button type="button" class="flag mail-cta" data-f="link" title="https://northwlnd-verify.example/login">Verify my account</button></p>
          <p><button type="button" class="flag" data-f="otp">To confirm it is you, reply with the OTP we just sent to your phone.</button></p>
          <p>Thank you for banking with us.<br>Northwind Bank Security Team</p>
        </div>
        <div class="mail-att"><button type="button" class="flag" data-f="attach"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6 2h6l4 4v12H6zM12 2v4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>Statement.pdf.html</button></div>
      </article>
    </div>
    <aside class="ph-side" aria-label="Red flags">
      <div class="ph-prog"><b data-ph-n>0</b> of ${total} red flags<div class="ph-bar"><i data-ph-bar></i></div></div>
      <ol class="ph-list">${keys.map((k) => `<li data-ph="${k}"><span class="ph-chk" aria-hidden="true"></span><span class="ph-name">?</span></li>`).join('')}</ol>
      <p class="ph-tip" aria-live="polite">Hover over the button, or tap and hold it, to see where it really goes.</p>
    </aside>
  </div>`;
    const tip = el.querySelector('.ph-tip');
    el.querySelectorAll('.flag').forEach((b) => b.addEventListener('click', () => {
        const f = b.dataset.f;
        found.add(f);
        b.classList.add('found');
        b.setAttribute('aria-label', `${b.textContent}. Red flag found.`);
        const li = el.querySelector(`[data-ph="${f}"]`);
        li.classList.add('on');
        li.querySelector('.ph-name').textContent = names[f];
        el.querySelector('[data-ph-n]').textContent = String(found.size);
        el.querySelector('[data-ph-bar]').style.width = `${(found.size / total) * 100}%`;
        const done = found.size === total;
        tip.innerHTML = `<strong>${names[f]}.</strong> ${flags[f]}${done ? '<br><br><strong>All six found.</strong> Phishing analysis is one of my core skills, and I run email security on Trend Micro at PB Pay.' : ''}`;
        if (done) {
            window.dispatchEvent(new CustomEvent('kv:emote', { detail: { emotion: 'excited', ms: 2200 } }));
            window.dispatchEvent(new CustomEvent('lab:done', { detail: 'phish' }));
        }
    }));
}
