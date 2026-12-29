// Correlation graph: Sattwik at the hub, linked to employers, results, defence layers and tools.
// Every node and every link is a CV fact.
const col = { result: 90, employer: 320, hub: 560, domain: 800, tool: 1040 };
const spread = (n, top, bottom) => Array.from({ length: n }, (_, i) => (n === 1 ? (top + bottom) / 2 : top + ((bottom - top) * i) / (n - 1)));
const employers = [
    { id: 'airtel', label: 'Bharti Airtel', title: 'Information Security Analyst', detail: 'Mar 2022 to Sep 2023. I worked in a 24/7 SOC, detecting and containing threats across SIEM, EDR/XDR, proxy and DLP.' },
    { id: 'pbz', label: 'Policybazaar', title: 'Executive, Information Security (Security Operations)', detail: 'Oct 2023 to Nov 2025. I ran threat monitoring on IBM QRadar, owned high-priority escalations and mentored L1 analysts.' },
    { id: 'pbpay', label: 'PB Pay', title: 'Senior Executive, Information Security (Security Operations)', detail: 'Dec 2025 to now, by internal transfer from Policybazaar. I own security operations for an RBI-regulated payment aggregator.' },
];
const domains = [
    { id: 'd-detect', label: 'Detection & Response', title: 'Detection and response', detail: 'SIEM, UEBA and incident response at all three employers.' },
    { id: 'd-endpoint', label: 'Endpoint', title: 'Endpoint protection (EPP / EDR / XDR)', detail: 'Trend Micro Apex One and Vision One at PB Pay; CrowdStrike, Trend Micro and Microsoft Defender at Airtel.' },
    { id: 'd-email', label: 'Email', title: 'Email security', detail: 'Trend Micro Email Security at PB Pay and Policybazaar, against phishing and email-borne threats.' },
    { id: 'd-web', label: 'Web & Zero Trust', title: 'Web and zero trust access (SWG / ZTNA)', detail: 'TrendAI ZTSA at PB Pay, web proxy and secure internet access at Policybazaar, Zscaler at Airtel.' },
    { id: 'd-dlp', label: 'DLP', title: 'Data loss prevention', detail: 'KiteCyber (after Netwrix) at PB Pay; Forcepoint and Trellix at Policybazaar; Forcepoint, Trellix and Microsoft Purview DLP at Airtel.' },
    { id: 'd-audit', label: 'Audits', title: 'Audits and compliance', detail: 'Represented the SOC in PCI DSS, ISO 27001 and RBI SAR audits at PB Pay, answering auditor queries directly.' },
    { id: 'd-build', label: 'Builds', title: 'Tools I built', detail: 'DocUtils, live at PB Pay. SandFort, a malware sandboxing tool that won the Jury Award at Policybazaar Hackathon 3.0.' },
];
const tools = [
    { id: 't-sentinel', label: 'Microsoft Sentinel', domain: 'd-detect', at: ['pbpay'], detail: 'Analytics rules, UEBA, KQL and ingestion tuning at PB Pay.' },
    { id: 't-qradar', label: 'IBM QRadar', domain: 'd-detect', at: ['pbz'], detail: 'Threat monitoring and SIEM use cases at Policybazaar.' },
    { id: 't-seceon', label: 'Seceon', domain: 'd-detect', at: ['airtel'], detail: 'SIEM in Airtel’s 24/7 SOC.' },
    { id: 't-apex', label: 'Apex One & Vision One', domain: 'd-endpoint', at: ['pbpay'], detail: 'EPP and XDR on Trend Micro at PB Pay.' },
    { id: 't-crowdstrike', label: 'CrowdStrike', domain: 'd-endpoint', at: ['airtel'], detail: 'Detected and contained advanced threats at Airtel.' },
    { id: 't-defender', label: 'Microsoft Defender', domain: 'd-endpoint', at: ['airtel'], detail: 'Endpoint detection at Airtel.' },
    { id: 't-tmemail', label: 'Trend Micro Email Security', domain: 'd-email', at: ['pbpay', 'pbz'], detail: 'Email security at PB Pay and Policybazaar.' },
    { id: 't-ztsa', label: 'TrendAI ZTSA', domain: 'd-web', at: ['pbpay'], detail: 'SWG and ZTNA on TrendAI Zero Trust Secure Access at PB Pay.' },
    { id: 't-zscaler', label: 'Zscaler', domain: 'd-web', at: ['airtel'], detail: 'Web proxy at Airtel.' },
    { id: 't-kitecyber', label: 'KiteCyber', domain: 'd-dlp', at: ['pbpay'], detail: 'DLP at PB Pay, replacing Netwrix.' },
    { id: 't-netwrix', label: 'Netwrix', domain: 'd-dlp', at: ['pbpay'], detail: 'DLP at PB Pay before KiteCyber.' },
    { id: 't-forcepoint', label: 'Forcepoint', domain: 'd-dlp', at: ['pbz', 'airtel'], detail: 'DLP policies at Policybazaar and Airtel.' },
    { id: 't-trellix', label: 'Trellix', domain: 'd-dlp', at: ['pbz', 'airtel'], detail: 'DLP policies at Policybazaar and Airtel.' },
    { id: 't-o365', label: 'Microsoft Purview DLP', domain: 'd-dlp', at: ['airtel'], detail: 'DLP at Airtel.' },
    { id: 't-pci', label: 'PCI DSS', domain: 'd-audit', at: ['pbpay'], detail: 'Represented the SOC in the PCI DSS audit.' },
    { id: 't-iso', label: 'ISO 27001', domain: 'd-audit', at: ['pbpay'], detail: 'Represented the SOC in the ISO 27001 audit.' },
    { id: 't-rbi', label: 'RBI SAR', domain: 'd-audit', at: ['pbpay'], detail: 'Represented the SOC in the RBI SAR audit.' },
    { id: 't-docutils', label: 'DocUtils', domain: 'd-build', at: ['pbpay'], detail: 'Internal document-processing web app, live at PB Pay, secured with Entra ID SSO.' },
    { id: 't-sandfort', label: 'SandFort', domain: 'd-build', at: ['pbz'], detail: 'Malware sandboxing tool; Jury Award, Policybazaar Hackathon 3.0.' },
];
const usedAt = {
    'd-detect': ['airtel', 'pbz', 'pbpay'], 'd-endpoint': ['airtel', 'pbpay'], 'd-email': ['pbz', 'pbpay'],
    'd-web': ['airtel', 'pbz', 'pbpay'], 'd-dlp': ['airtel', 'pbz', 'pbpay'], 'd-audit': ['pbpay'], 'd-build': ['pbz', 'pbpay'],
};
const ey = spread(employers.length, 170, 470), dy = spread(domains.length, 85, 590), ty = spread(tools.length, 70, 610);
export const nodes = [
    { id: 'hub', label: 'Sattwik Chakraborty', kind: 'hub', x: col.hub, y: 320, title: 'Sattwik Chakraborty', detail: 'Senior Information Security Executive, Security Operations. 5 years across SOC, incident response and infrastructure security.' },
    ...employers.map((e, i) => ({ ...e, kind: 'employer', x: col.employer, y: ey[i] })),
    ...domains.map((d, i) => ({ ...d, kind: 'domain', x: col.domain, y: dy[i], badge: String(tools.filter((t) => t.domain === d.id).length) })),
    ...tools.map((t, i) => ({ id: t.id, label: t.label, kind: 'tool', x: col.tool, y: ty[i], title: t.label, detail: t.detail })),
];
export const edges = [
    ...employers.map((e) => ({ a: 'hub', b: e.id, kind: 'core' })),
    ...domains.map((d) => ({ a: 'hub', b: d.id, kind: 'core' })),
    ...Object.entries(usedAt).flatMap(([d, emps]) => emps.map((e) => ({ a: e, b: d, kind: 'corr' }))),
    ...tools.map((t) => ({ a: t.domain, b: t.id, kind: 'tool' })),
    // Employer-to-tool links are drawn only when one of their ends is selected.
    ...tools.flatMap((t) => t.at.map((e) => ({ a: e, b: t.id, kind: 'reach' }))),
];
export const counts = { employers: employers.length, domains: domains.length, tools: tools.length, links: 0 };
counts.links = edges.length;
