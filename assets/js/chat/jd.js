// Job-description matcher. Compares a pasted JD against facts in cv.ts only.
import { person, yearsOfExperience, skills, notOnCv } from '../data/cv.js?v=8b163fb5';
import { normalize } from './fuzzy.js?v=8b163fb5';
import { findTools } from './engine.js?v=8b163fb5';
// Generic requirement concepts that JDs use instead of product names.
const concepts = [
    { label: 'SIEM', re: /\bsiem\b|log (management|analysis)|security monitoring/, mark: 'ok', note: 'Microsoft Sentinel (PB Pay), IBM QRadar (Policybazaar), Seceon (Airtel)' },
    { label: 'EDR / XDR', re: /\bedr\b|\bxdr\b|\bepp\b|endpoint (detection|security|protection)|antivirus|anti.?malware/, mark: 'ok', note: 'Trend Micro Apex One and Vision One (PB Pay); CrowdStrike, Defender (Airtel)' },
    { label: 'DLP', re: /\bdlp\b|data loss|data leak/, mark: 'ok', note: 'KiteCyber and Netwrix (PB Pay); Forcepoint, Trellix, Microsoft Purview DLP' },
    { label: 'Email security', re: /email security|email gateway|\bseg\b|anti.?phishing/, mark: 'ok', note: 'Trend Micro Email Security (PB Pay, Policybazaar)' },
    { label: 'Web proxy / zero trust', re: /\bproxy\b|\bswg\b|zero trust|\bztna\b|\bsase\b|\bsse\b/, mark: 'ok', note: 'TrendAI ZTSA (PB Pay, Policybazaar), Trend Micro Web Security, Zscaler' },
    { label: 'Incident response', re: /incident (response|handling|management)|\bir\b|containment|triage/, mark: 'ok', note: 'Leads IR end to end at PB Pay under SLAs' },
    { label: 'Threat hunting', re: /threat hunt/, mark: 'ok', note: 'Listed competency; investigated malicious URLs, IPs and hashes' },
    { label: 'Detection engineering', re: /detection (engineering|rules?|content|use.?cases?)|use.?cases?|correlation rules?|analytics rules?/, mark: 'ok', note: 'Active Sentinel analytics rules +49% with alerts −23%; QRadar use cases' },
    { label: 'UEBA', re: /\bueba\b|behaviou?r(al)? analytics/, mark: 'ok', note: 'Tunes UEBA in Sentinel; built UEBA use cases in QRadar' },
    { label: 'Malware analysis', re: /malware (analysis|sandbox)|sandbox/, mark: 'ok', note: 'Sandboxing at Airtel; built SandFort' },
    { label: 'Phishing analysis', re: /phishing/, mark: 'ok', note: 'Core competency; email security on Trend Micro' },
    { label: 'Identity and access', re: /\biam\b|identity|access (review|management|control)|active directory/, mark: 'ok', note: 'Active Directory and periodic access reviews' },
    { label: 'Compliance audits (PCI DSS, ISO 27001, RBI SAR)', re: /\baudits?\b|pci|iso ?27001|\bsar\b|system audit|\brbi\b|compliance/, mark: 'ok', note: 'Represented the SOC in PCI DSS, ISO 27001 and RBI SAR audits at PB Pay' },
    { label: 'Team leadership', re: /\blead(ing)? (a )?team|team lead|people management|mentor|coach|manage (a )?team|supervis|line manag/, mark: 'ok', note: 'Decision-maker for third-party SOC vendor and internal ops team; mentored L1s' },
    { label: 'Vendor / MSSP management', re: /vendor|mssp|managed (security|soc)|third.?part(y|ies)|outsourc|\bpocs?\b|proof of concept|tool evaluation/, mark: 'ok', note: 'Primary contact for the third-party SOC vendor; led POCs, 4 tools adopted' },
    { label: 'Stakeholder management', re: /stakeholder|senior (leadership|management)|business case|present(ing|ation)s? to|reporting to (management|leadership)/, mark: 'ok', note: 'Weekly to quarterly service reviews; business cases and reports to leadership' },
    { label: 'SLA / KPI ownership', re: /\bsla|\bkpi|\bmttd|\bmttr|metrics/, mark: 'ok', note: 'Resolution SLA adherence 41% to 93% in 3 months' },
    { label: 'ITSM / ticketing', re: /\bitsm\b|\bitil\b|servicenow|ticketing/, mark: 'ok', note: 'BMC ServiceNow at Airtel; taught ITSM practice to L1s' },
    { label: '24/7 SOC operations', re: /24\s*[x/]\s*7|shift|round the clock|\bsoc\b/, mark: 'ok', note: '24/7 SOC at Airtel; leads SecOps at PB Pay' },
    { label: 'Patching and hardening', re: /patch(ing)?|hardening|cis benchmark/, mark: 'ok', note: 'Drives patching and hardening at PB Pay' },
    { label: 'AI / automation', re: /\bai\b|artificial intelligence|gen ?ai|\bllm\b|automation|automate/, mark: 'mid', note: 'AI-assisted reporting automation and KQL development; not ML engineering' },
    { label: 'SOAR', re: /\bsoar\b|playbook/, mark: 'mid', note: 'Sentinel SIEM and SOAR training; AI-assisted automation; built SandFort' },
    { label: 'Cloud security', re: /cloud security|\bazure\b|\baws\b|\bgcp\b/, mark: 'mid', note: 'AZ-104 Azure Administrator training; runs DLP across cloud' },
    { label: 'Scripting', re: /python|scripting|powershell|automation scripts?/, mark: 'mid', note: 'Built DocUtils in Flask (Python); scripting is not listed separately' },
    { label: 'Threat intelligence', re: /threat intel|\bcti\b|\bioc/, mark: 'mid', note: 'Investigated malicious URLs, IPs, hashes; documented IOCs' },
    { label: 'Other frameworks (NIST, SOC 2)', re: /\bnist\b|soc ?2\b|hipaa|gdpr/, mark: 'mid', note: 'Not on my CV. Closest: PCI DSS, ISO 27001 and RBI SAR audits' },
    { label: 'Vulnerability management / VAPT', re: /vulnerabilit|\bvapt\b|pen.?test|penetration/, mark: 'no', note: 'Not my area. Closest: patching, hardening and access reviews' },
    { label: 'MITRE ATT&CK', re: /mitre|att&?ck/, mark: 'no', note: 'Not on my CV. Closest: detection engineering on Sentinel' },
    { label: 'Digital forensics', re: /forensic/, mark: 'no', note: 'Not on my CV. Closest: IR with root cause analysis' },
    { label: 'Network security / firewalls', re: /firewall|network security|\bids\b|\bips\b|\bndr\b/, mark: 'no', note: 'Not on my CV. Closest: proxy and zero trust access' },
    { label: 'Degree in CS / IT', re: /\bdegree\b|bachelor|b\.?\s?tech|b\.?e\b|computer science|\bmca\b|\bbca\b/, mark: 'ok', note: 'MCA and BCA' },
];
const certMap = [
    { re: /\bcissp\b/, label: 'CISSP' }, { re: /\bcism\b/, label: 'CISM' }, { re: /\bceh\b/, label: 'CEH' },
    { re: /\boscp\b/, label: 'OSCP' }, { re: /security\+|comptia/, label: 'CompTIA Security+' }, { re: /\bcysa/, label: 'CySA+' },
    { re: /\bgcih\b/, label: 'GCIH' }, { re: /sc.?200/, label: 'SC-200' }, { re: /\bcisa\b/, label: 'CISA' },
];
const ncr = /gurugram|gurgaon|delhi|\bncr\b|noida|faridabad|ghaziabad/;
const india = /bengaluru|bangalore|mumbai|pune|hyderabad|chennai|kolkata|ahmedabad|jaipur|chandigarh|kochi|indore|lucknow|coimbatore|\bindia\b/;
const abroad = /dubai|\buae\b|abu dhabi|singapore|london|\buk\b|united kingdom|\busa\b|united states|canada|australia|germany|europe|riyadh|saudi|qatar|doha|malaysia/;
function extractTitle(raw) {
    const m = raw.match(/(?:job title|position|role|designation)\s*[:\-–]\s*(.{3,80})/i);
    if (m)
        return m[1].trim().replace(/\s+/g, ' ');
    const first = raw.split(/\n/).map((l) => l.trim()).find((l) => l.length > 3);
    if (first && first.length <= 80 && /lead|manager|analyst|engineer|head|specialist|architect|consultant|officer|director|soc/i.test(first))
        return first;
    return '';
}
function roleCheck(t, title) {
    const tt = (title || t.slice(0, 400)).toLowerCase();
    const domain = /\bsoc\b|security operations|secops|incident|detection|siem|blue team|cyber defen[cs]e|threat|infrastructure security/.test(t);
    const target = /team lead|\blead\b|assistant manager|deputy manager|soc manager|security operations manager|manager/.test(tt);
    const senior = /\bhead\b|director|\bciso\b|vice president|\bvp\b|chief/.test(tt);
    const ic = /analyst|engineer|specialist|associate|executive/.test(tt) && !target;
    const roles = person.targetRoles.join(', ');
    if (senior)
        return { label: 'Role level', mark: 'mid', note: `More senior than my targets (${roles})` };
    if (target && domain)
        return { label: 'Role fit', mark: 'ok', note: `Security operations leadership, matching my targets: ${roles}` };
    if (target)
        return { label: 'Role fit', mark: 'mid', note: 'Level matches my targets, but the focus looks outside security operations' };
    if (ic && domain)
        return { label: 'Role fit', mark: 'mid', note: `Individual contributor role in my domain. I’m targeting ${roles}` };
    if (domain)
        return { label: 'Role fit', mark: 'ok', note: 'Security operations role, my core domain' };
    return { label: 'Role fit', mark: 'mid', note: 'Could not tell the role level from the text' };
}
function yearsCheck(t) {
    const have = yearsOfExperience();
    const re = /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|to)\s*(\d{1,2})\s*\+?)?\s*(?:years?|yrs?)/g;
    let min = null, max = null;
    for (const m of t.matchAll(re)) {
        const a = Number(m[1]), b = m[2] ? Number(m[2]) : null;
        if (a > 30)
            continue;
        if (min === null || a > min) {
            min = a;
            max = b;
        }
    }
    if (min === null)
        return null;
    const req = max ? `${min} to ${max} years` : `${min}+ years`;
    const hv = `${Math.floor(have)}+ years (since Mar 2022)`;
    if (have >= min)
        return { label: 'Experience', mark: 'ok', note: `JD asks ${req}; I have ${hv}` };
    if (have >= min - 1.5)
        return { label: 'Experience', mark: 'mid', note: `JD asks ${req}; I have ${hv}, slightly under` };
    return { label: 'Experience', mark: 'no', note: `JD asks ${req}; I have ${hv}` };
}
function locationCheck(t) {
    if (/\bremote\b|work from home|\bwfh\b/.test(t) && !ncr.test(t))
        return { label: 'Location', mark: 'ok', note: 'Remote role; I’m in Gurugram' };
    if (ncr.test(t))
        return { label: 'Location', mark: 'ok', note: 'Delhi NCR role; I’m based in Gurugram' };
    if (abroad.test(t))
        return { label: 'Location', mark: 'mid', note: 'Overseas role. Work authorisation is not on my CV, so confirm with me' };
    if (india.test(t))
        return { label: 'Location', mark: 'ok', note: 'Outside Gurugram, so confirm with me' };
    return null;
}
// Skip a generic concept when a named tool already covers the same requirement.
const overlaps = {
    SOAR: ['SOAR platforms'], Scripting: ['Flask (Python)', 'PowerShell'], 'Team leadership': ['SOC leadership & vendor coordination'],
    'Email security': ['Trend Micro Email Security'], 'Malware analysis': ['Malware sandboxing'],
    'Compliance audits (PCI DSS, ISO 27001, RBI SAR)': ['Audit support (PCI DSS, ISO 27001, RBI SAR)'],
    'Digital forensics': ['Digital forensics'], 'Vulnerability management / VAPT': ['Vulnerability management / VAPT', 'Penetration testing'],
    'Cloud security': ['AWS', 'Microsoft Azure'], 'Other frameworks (NIST, SOC 2)': ['NIST / SOC 2'],
    'Network security / firewalls': ['Firewall administration'], 'Web proxy / zero trust': ['Netskope'], 'MITRE ATT&CK': ['MITRE ATT&CK'],
    'AI / automation': ['AI-assisted security automation'], 'Patching and hardening': ['Patch management'],
    'Vendor / MSSP management': ['Vendor management'], 'Incident response': ['Incident response'], 'Detection engineering': ['Detection engineering'],
    UEBA: ['UEBA'], 'Threat hunting': ['Threat hunting'], 'Phishing analysis': ['Phishing analysis'],
};
export function matchJD(raw) {
    const t = raw.toLowerCase();
    const title = extractTitle(raw);
    const role = roleCheck(t, title);
    const years = yearsCheck(t);
    const location = locationCheck(t);
    const notice = null;
    const checks = [];
    const seen = new Set();
    for (const h of findTools(normalize(raw))) {
        if (seen.has(h.name))
            continue;
        seen.add(h.name);
        if (h.kind === 'have') {
            const s = skills.find((x) => x.name === h.name);
            const partial = s.name === 'Microsoft Azure' || (s.name === 'Flask (Python)' && h.alias !== 'flask') || (s.name === 'AI-assisted security automation' && /machine learning|\bml\b|data scien/.test(t));
            checks.push({ label: s.name, mark: partial ? 'mid' : 'ok', note: s.evidence.replace(/^Yes\. /, '') });
        }
        else {
            const m = notOnCv.find((x) => x.name === h.name);
            checks.push({ label: m.name, mark: 'no', note: `Not on my CV. Closest: ${m.closest}` });
        }
    }
    for (const c of concepts) {
        if (!c.re.test(t) || seen.has(c.label) || (overlaps[c.label] || []).some((n) => seen.has(n)))
            continue;
        seen.add(c.label);
        checks.push({ label: c.label, mark: c.mark, note: c.note });
    }
    for (const c of certMap) {
        if (c.re.test(t) && !seen.has(c.label) && !checks.some((x) => x.label === c.label)) {
            seen.add(c.label);
            checks.push({ label: c.label, mark: 'no', note: 'Not held. I have the Log360 certification, plus AZ-104 and Sentinel SIEM/SOAR training' });
        }
    }
    const val = (m) => (m === 'ok' ? 1 : m === 'mid' ? 0.5 : 0);
    const parts = [];
    if (checks.length)
        parts.push({ w: 55, v: checks.reduce((a, c) => a + val(c.mark), 0) / checks.length });
    parts.push({ w: 15, v: val(role.mark) });
    if (years)
        parts.push({ w: 20, v: val(years.mark) });
    if (location)
        parts.push({ w: 10, v: val(location.mark) });
    const wsum = parts.reduce((a, p) => a + p.w, 0);
    const pct = Math.round((parts.reduce((a, p) => a + p.w * p.v, 0) / wsum) * 100);
    const verdict = pct >= 80 ? 'Strong match' : pct >= 60 ? 'Good match' : pct >= 40 ? 'Partial match' : 'Weak match';
    checks.sort((a, b) => val(b.mark) - val(a.mark));
    return { title, pct, verdict, role, years, location, notice, skills: checks };
}
export function reportToText(r) {
    const sym = (m) => (m === 'ok' ? '✓' : m === 'mid' ? '~' : '✗');
    return [
        `Match: ${r.pct}% (${r.verdict})${r.title ? ` for ${r.title}` : ''}`,
        `${sym(r.role.mark)} ${r.role.label}: ${r.role.note}`,
        ...(r.years ? [`${sym(r.years.mark)} ${r.years.label}: ${r.years.note}`] : []),
        ...(r.location ? [`${sym(r.location.mark)} ${r.location.label}: ${r.location.note}`] : []),
        ...(r.notice ? [`${sym(r.notice.mark)} ${r.notice.label}: ${r.notice.note}`] : []),
        ...r.skills.map((c) => `${sym(c.mark)} ${c.label}: ${c.note}`),
    ].join('\n');
}
