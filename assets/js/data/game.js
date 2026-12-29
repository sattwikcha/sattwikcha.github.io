// Night Shift: the alerts a visitor triages. Each right call unlocks one chapter of the CV.
// Scenarios are made up and generic; every unlocked chapter uses CV facts only.
export const alerts = [
    {
        id: 'beacon', severity: 'High', source: 'EDR / XDR', answer: 'threat',
        title: 'Laptop beaconing to an unknown IP',
        detail: 'Every 60 seconds a laptop calls an IP with no reputation. The process behind it is an unsigned file in a temp folder.',
        hint: 'Unsigned file, fixed interval, unknown IP. That is a beacon, not noise.',
        chapter: {
            tag: 'Bharti Airtel, 2022 to 2023', link: '#role-airtel',
            title: 'Where it started: a 24/7 SOC',
            body: 'Detected and contained threats with Seceon SIEM, CrowdStrike, Trend Micro and Microsoft Defender, sandboxed malware and logged the IOCs.',
        },
    },
    {
        id: 'phish', severity: 'Medium', source: 'Email security', answer: 'threat',
        title: 'User reports a “salary revision” email',
        detail: 'The sender domain is 3 days old and the link opens a look-alike sign-in page.',
        hint: 'A 3-day-old domain and a fake sign-in page: real phishing.',
        chapter: {
            tag: 'Policybazaar, 2023 to 2025', link: '#role-policybazaar',
            title: 'Owning the escalations',
            body: 'Investigated malicious URLs, IPs and hashes, owned high-priority escalations on IBM QRadar, hardened Trend Micro Email Security against phishing and mentored L1 analysts.',
        },
    },
    {
        id: 'noise', severity: 'Low', source: 'Microsoft Sentinel', answer: 'noise',
        title: 'One rule fired 400 times this hour',
        detail: 'Every hit comes from the vulnerability scanner during its scheduled weekly run.',
        hint: 'All 400 hits are the scheduled scanner. Tune the rule, don’t chase it.',
        chapter: {
            tag: 'PB Pay, detection engineering', link: '#role-pbpay',
            title: 'Fewer, better alerts',
            body: 'Tuned SIEM analytics and UEBA: active rules up 49%, triggered alerts down 23%. Filtering scan noise and duplicates cut ingestion 24% with no impact on SOC operations.',
        },
    },
    {
        id: 'dlp', severity: 'High', source: 'Data loss prevention', answer: 'threat',
        title: 'Confidential sheet uploaded to personal cloud',
        detail: 'A spreadsheet tagged confidential left the network through a browser upload to a personal account.',
        hint: 'Confidential data leaving for a personal account is a real incident.',
        chapter: {
            tag: 'Across all three roles', link: '#skills',
            title: 'Data does not walk out',
            body: 'Runs DLP on KiteCyber at PB Pay (Netwrix before it), and enforced Forcepoint, Trellix and Microsoft Purview DLP at Policybazaar and Airtel.',
        },
    },
    {
        id: 'sla', severity: 'Critical', source: 'Incident queue', answer: 'threat',
        title: '12 incidents about to breach SLA',
        detail: 'The queue is ageing, severities are unclear and nobody owns the oldest tickets.',
        hint: 'An ageing queue is a real problem: it needs owners and clocks.',
        chapter: {
            tag: 'PB Pay, Dec 2025 to now', link: '#role-pbpay',
            title: 'Every alert gets an owner and a clock',
            body: 'Set severity-based SLAs and led response end to end: adherence climbed within 3 months.',
        },
    },
];
/** Resolution SLA shown in the HUD: 41% at the start, 93% once the queue is clear. */
export const slaFor = (resolved) => Math.round(41 + (52 * resolved) / alerts.length);
