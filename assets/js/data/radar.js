// Threat radar: a simulated IOC feed. The indicators are fictional (RFC 5737 IPs, .example domains);
// what is real is how each type is handled, which comes from Sattwik's CV.
/** Kill-chain rings, outer to inner. The closer to the centre, the closer to the crown jewels. */
export const stages = ['Recon', 'Delivery', 'Exploit & access', 'Command & control', 'Objectives'];
export const actions = [
    { id: 'block', label: 'Block it', hint: 'Block the sender, URL, domain or file' },
    { id: 'isolate', label: 'Isolate / revoke', hint: 'Isolate the device or kill the session' },
    { id: 'escalate', label: 'Escalate', hint: 'Open an incident and bring in the owner' },
    { id: 'tune', label: 'Tune out as noise', hint: 'Known-good or noise: fix the rule, not the user' },
];
export const kinds = [
    { id: 'scan', label: 'Scanner noise', code: 'SCAN', stage: 0, layer: 'SIEM', tools: ['Microsoft Sentinel'],
        action: 'Filtered before ingestion',
        steps: ['Confirm it is a known vulnerability scanner', 'Filter the noise at ingestion, keep a summary', 'Watch for the same source turning up in later stages'],
        best: 'tune', why: 'A known scanner sweeping ports is noise. Filter it, and only care if the same source shows up deeper in the chain.',
        evidence: 'At PB Pay I filtered vulnerability-scan noise and duplicate logs, cutting Sentinel ingestion by 24% with no impact on SOC operations.', ask: 'Sentinel ingestion' },
    { id: 'phish', label: 'Phishing URL', code: 'PHISH', stage: 1, layer: 'Email', tools: ['Trend Micro Email Security'],
        action: 'Quarantined at the email gateway',
        steps: ['Pull every copy of the mail from inboxes', 'Block the sender and the URL', 'Check who clicked, and reset their sessions'],
        best: 'block', ok: 'escalate', why: 'Block the sender and URL first and pull every copy, then check who clicked. Escalate only if someone did.',
        evidence: 'I manage email security on Trend Micro at PB Pay, and configured Trend Micro Email Security against phishing at Policybazaar.', ask: 'email security' },
    { id: 'url', label: 'Malicious domain', code: 'URL', stage: 1, layer: 'Web & zero trust', tools: ['TrendAI ZTSA', 'Zscaler'],
        action: 'Blocked at the secure web gateway',
        steps: ['Block the domain on the web gateway', 'Find every device that resolved it', 'Hunt for the same infrastructure'],
        best: 'block', why: 'A bad domain is cheapest to stop at the web gateway: block it, then find who already resolved it.',
        evidence: 'I manage SWG/ZTNA on TrendAI Zero Trust Secure Access at PB Pay, and worked threats alongside Zscaler at Airtel.', ask: 'ZTSA' },
    { id: 'hash', label: 'Malware hash', code: 'HASH', stage: 2, layer: 'Endpoint', tools: ['Apex One', 'Sandbox'],
        action: 'Quarantined and detonated in a sandbox',
        steps: ['Quarantine the file on every endpoint that has it', 'Detonate it in a sandbox and record the IOCs', 'Push the new IOCs to detections'],
        best: 'isolate', ok: 'block', why: 'A malicious file already on a laptop means the device may be compromised. Isolate first, then block the hash everywhere.',
        evidence: 'I analysed malware in sandboxes at Airtel, and built SandFort, a sandboxing tool that won the Policybazaar Hackathon 3.0 Jury Award.', ask: 'SandFort' },
    { id: 'ueba', label: 'Impossible travel', code: 'UEBA', stage: 2, layer: 'Identity', tools: ['Sentinel UEBA'],
        action: 'Session revoked, user verified',
        steps: ['Revoke the session and force re-authentication', 'Verify with the user out of band', 'Tune the UEBA policy if it was a false positive'],
        best: 'isolate', ok: 'escalate', why: 'Two countries in 40 minutes is likely a stolen session. Revoke it now, then verify with the user.',
        evidence: 'I tune UEBA policies in Microsoft Sentinel at PB Pay, and built UEBA use cases on IBM QRadar at Policybazaar.', ask: 'UEBA' },
    { id: 'c2', label: 'C2 beacon', code: 'C2', stage: 3, layer: 'Endpoint & XDR', tools: ['Vision One', 'CrowdStrike'],
        action: 'Endpoint isolated, IP blocked',
        steps: ['Isolate the endpoint', 'Block the IP and find the process behind the beacon', 'Root cause, then return the device clean'],
        best: 'isolate', ok: 'escalate', why: 'A beacon means something is already talking out. Isolate the endpoint before anything else, then escalate.',
        evidence: 'I manage Trend Micro Vision One XDR at PB Pay, and contained advanced threats with CrowdStrike at Airtel.', ask: 'XDR' },
    { id: 'dlp', label: 'Data exfiltration', code: 'DLP', stage: 4, layer: 'DLP', tools: ['KiteCyber', 'Forcepoint'],
        action: 'Upload blocked, owner notified',
        steps: ['Block the transfer and preserve the evidence', 'Check intent with the user and their manager', 'Tighten the policy that let it get this far'],
        best: 'escalate', ok: 'block', why: 'The upload is already blocked by policy; what matters now is intent. Escalate to the user and their manager with evidence.',
        evidence: 'I manage DLP on KiteCyber at PB Pay, and enforced Forcepoint and Trellix DLP at Policybazaar and Airtel.', ask: 'DLP' },
];
/** Where an indicator was seen from, as a region and a few cities in it. The SOC is in Gurugram. */
export const SOC = { lat: 28.46, lon: 77.03 };
export const regions = [
    { id: 'na', label: 'North America', cities: [[40.7, -74], [43.7, -79.4], [32.8, -96.8], [37.8, -122.4]] },
    { id: 'sa', label: 'South America', cities: [[-23.5, -46.6], [4.7, -74.1]] },
    { id: 'eu', label: 'Europe', cities: [[51.5, -0.1], [50.1, 8.7], [52.4, 4.9], [44.4, 26.1]] },
    { id: 'ru', label: 'Russia & Central Asia', cities: [[55.8, 37.6], [55, 82.9], [43.2, 76.9]] },
    { id: 'me', label: 'Middle East', cities: [[25.2, 55.3], [35.7, 51.4], [24.7, 46.7]] },
    { id: 'af', label: 'Africa', cities: [[6.5, 3.4], [-1.3, 36.8], [-26.2, 28], [30, 31.2]] },
    { id: 'ea', label: 'East Asia', cities: [[39.9, 116.4], [37.6, 127], [35.7, 139.7]] },
    { id: 'se', label: 'South-East Asia', cities: [[1.35, 103.8], [-6.2, 106.8], [21, 105.8]] },
    { id: 'oc', label: 'Oceania', cities: [[-33.9, 151.2], [-37.8, 145]] },
    { id: 'in', label: 'Inside the network', cities: [[28.46, 77.03]] },
];
const hex = (n, rnd) => Array.from({ length: n }, () => Math.floor(rnd() * 16).toString(16)).join('');
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const words = ['payroll', 'kyc', 'invoice', 'secure', 'login', 'verify', 'update', 'docs', 'wallet', 'refund', 'portal', 'helpdesk'];
const files = ['payroll_q3.xlsx', 'merchant_list.csv', 'board_deck.pdf', 'source_backup.zip', 'audit_evidence.zip'];
/** A fictional indicator for a type. Everything is defanged or from documentation ranges. */
export function indicator(t, rnd) {
    const ip = () => `${pick(['203.0.113', '198.51.100', '192.0.2'], rnd)}.${1 + Math.floor(rnd() * 254)}`;
    switch (t) {
        case 'scan': return `${ip()} port sweep`;
        case 'phish': return `hxxps://${pick(words, rnd)}-${pick(words, rnd)}[.]example`;
        case 'url': return `${pick(words, rnd)}-cdn[.]example/${hex(4, rnd)}.js`;
        case 'hash': return `sha256 ${hex(8, rnd)}…${hex(6, rnd)}`;
        case 'ueba': return `user${10 + Math.floor(rnd() * 89)}@corp.example, 2 countries in 40 min`;
        case 'c2': return `${ip()}:${pick(['443', '8443', '53'], rnd)} every 60 s`;
        case 'dlp': return `${pick(files, rnd)} → personal cloud`;
    }
}
/** Weighted mix: plenty of noise and phishing, a little C2 and exfiltration. */
export const mix = ['scan', 'scan', 'scan', 'phish', 'phish', 'phish', 'url', 'url', 'hash', 'hash', 'ueba', 'ueba', 'c2', 'dlp'];
