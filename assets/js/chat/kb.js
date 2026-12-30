import { person, skills, notOnCv, yearsOfExperience } from '../data/cv.js?v=8b163fb5';
const yrs = () => Math.round(yearsOfExperience());
/** Turns a third-person CV line ("At PB Pay he manages…") into Analyst Octo's voice ("At PB Pay I manage…"). */
export function firstPerson(t) {
    const verbs = { is: 'am', has: 'have', tunes: 'tune', builds: 'build', manages: 'manage', drives: 'drive', leads: 'lead', uses: 'use', runs: 'run', owns: 'own', holds: 'hold', completed: 'completed' };
    return t
        .replace(/\b([Hh])e (is|has|tunes|builds|manages|drives|leads|uses|runs|owns|holds)\b/g, (_m, _h, v) => `I ${verbs[v]}`)
        .replace(/\b(and|or) (tunes|builds|manages|drives|leads|uses|runs|owns|holds)\b/g, (_m, c, v) => `${c} ${verbs[v]}`)
        .replace(/\bHe\b/g, 'I').replace(/\bhe\b/g, 'I')
        .replace(/\bHis\b/g, 'My').replace(/\bhis\b/g, 'my')
        .replace(/\bhim\b/g, 'me');
}
export const intents = [
    // ---- small talk ----
    { id: 'good-morning', priority: 3, patterns: [/\bgood ?morning\b|\bgm\b|\bsuprabhat\b/], vocab: ['morning'], reply: { text: 'Good morning! I’m Analyst Octo, Sattwik’s AI twin. Ask me anything about my work, or paste a job description and I’ll check the fit.', emotion: 'happy' } },
    { id: 'good-afternoon', priority: 3, patterns: [/\bgood ?afternoon\b/], vocab: ['afternoon'], reply: { text: 'Good afternoon! What would you like to know about my work?', emotion: 'happy' } },
    { id: 'good-evening', priority: 3, patterns: [/\bgood ?evening\b/], vocab: ['evening'], reply: { text: 'Good evening! Ask me about my experience, skills or availability.', emotion: 'happy' } },
    { id: 'good-night', priority: 3, patterns: [/\bgood ?night\b|\bgn\b|\bnighty? ?night\b|\bsleep well\b/], vocab: ['night'], reply: { text: 'Good night! My CV will be right here tomorrow. Sleep well.', emotion: 'sleeping' } },
    { id: 'greet', priority: 2, patterns: [/^(hi+|hey+|hello+|hiya|yo|namaste|namaskar|hola|howdy|greetings|sup)\b/], vocab: ['hello', 'namaste', 'howdy', 'greetings'], reply: { text: 'Hi! I’m Analyst Octo, Sattwik’s AI twin. I answer only from my CV. Try asking about my experience, a tool, or whether I fit your role.', emotion: 'excited' } },
    { id: 'how-are-you', priority: 2, patterns: [/how are (you|u)\b|how r u|hows it going|how do you do|whats up/], vocab: [], reply: { text: 'Doing great, thanks for asking! Fully patched and alert. What would you like to know about my work?', emotion: 'happy' } },
    { id: 'thanks', priority: 2, patterns: [/\b(thanks|thank you|thx|ty|cheers|appreciate|dhanyavad|shukriya)\b/], vocab: ['thanks', 'appreciate'], reply: { text: 'You’re welcome! If I look like a fit, email or call me. The details are in the Contact section.', emotion: 'love' } },
    { id: 'bye', priority: 2, patterns: [/^(bye|goodbye|see (you|ya)|later|cya|ttyl)\b/], vocab: ['goodbye'], reply: { text: 'Bye for now! Thanks for stopping by.', emotion: 'love' } },
    { id: 'joke', priority: 2, patterns: [/\bjoke\b|make me laugh|something funny/], vocab: ['joke', 'funny'], reply: { text: 'Why did the alert go to therapy? It had too many false positives about itself. At PB Pay I cut triggered alerts by 23% anyway.', emotion: 'laughing' } },
    { id: 'tickle', priority: 3, patterns: [/tickl/], vocab: ['tickle', 'ticklish'], reply: { text: 'Hehehe! Stop, stop, that tickles! Eight arms means eight ticklish spots.', emotion: 'laughing' } },
    { id: 'mood-happy', priority: 3, patterns: [/are you happy|be happy|smile|dance/], vocab: ['happy', 'smile', 'dance'], reply: { text: 'Very happy! A quiet alert queue is my favourite kind of day.', emotion: 'excited' } },
    { id: 'mood-sad', priority: 3, patterns: [/are you sad|be sad|\bcry\b|feel(ing)? down/], vocab: ['sad', 'cry'], reply: { text: 'A little sad… someone clicked a phishing link. Don’t worry, we contained it.', emotion: 'sad' } },
    { id: 'mood-sleepy', priority: 3, patterns: [/sleep|tired|nap|good ?night/], vocab: ['sleepy', 'tired', 'nap'], reply: { text: 'Zzz… a SOC never really sleeps, but I can rest an eye or two. Move your mouse to wake me.', emotion: 'sleeping' } },
    { id: 'why-octopus', priority: 3, patterns: [/octopus|why .*(octopus|mascot|tentacle|arms)|your (look|avatar)/], vocab: ['octopus', 'mascot', 'tentacles'],
        reply: { text: 'Why an octopus? At PB Pay I run the whole security stack: SIEM, endpoint, email, web and zero trust, DLP and audits. One arm for each, and a shield and a magnifier for good measure.', emotion: 'excited' } },
    { id: 'who-kavach', priority: 2, patterns: [/who are you|what are you\b|your name|analyst octo|^octo$|who.* octo\b|mr\.? ?(octo|soc|chakraborty)|are you (a |the )?(real|bot|ai|human|robot)|are you sattwik|chatgpt|gpt\b|llm/], vocab: ['chakraborty', 'octo', 'analyst'], reply: { text: 'I’m Analyst Octo, Sattwik’s AI twin for this portfolio. I’m not the real Sattwik: I run entirely in your browser on a fixed set of facts from my CV, with no external AI service. To reach the real me, email or call. The details are in the Contact section.', emotion: 'happy' } },
    { id: 'radar', priority: 3, patterns: [/radar|\bioc|indicators? of compromise|threat feed|live feed|simulat/], vocab: ['radar', 'ioc', 'indicators'],
        reply: { text: 'The threat radar is a simulation I built for this site. Indicators move inward through the kill chain toward the SOC at the centre. The IPs and domains are fictional, but each playbook and tool is one I have used. Select any blip to see how I handle it.', emotion: 'excited' } },
    { id: 'pronounce', priority: 3, patterns: [/pronounc|how (do|to) (you )?say (his|the) name|say his name/], vocab: ['pronounce', 'pronunciation'], reply: { text: `My name is said ${person.sayAs}: Sattwik Chakraborty.`, emotion: 'happy' } },
    // ---- profile ----
    { id: 'summary', patterns: [/who is (sattwik|he)|tell me about (sattwik|him)|about (sattwik|him)|summary|introduce|overview|profile|in short|elevator pitch|background/], vocab: ['summary', 'introduce', 'overview', 'profile', 'background'],
        reply: { text: `I’m a cybersecurity professional with ${yrs()} years across SOC, incident response and infrastructure security. I lead security operations for PB Pay, an RBI-regulated payment aggregator: SOC SLAs, the third-party SOC vendor and internal team, Sentinel detection engineering, the security stack, and PCI DSS, ISO 27001 and RBI SAR audits.`, emotion: 'happy' } },
    { id: 'current', patterns: [/current(ly)? (role|job|position|company|employer)|where does he work|where is he working|what does he do|present (role|company)|job title|designation/], vocab: ['current', 'currently', 'designation', 'position', 'employer'],
        reply: { text: 'I’m Senior Executive, Information Security (Security Operations) at PB Pay Pvt. Ltd., part of the PB Fintech Group in Gurugram, since December 2025. PB Pay is a small team, so I own the whole security operations function. I moved there by internal transfer from Policybazaar, so it was not a job change.', emotion: 'happy' } },
    { id: 'years', patterns: [/how many years|years of experience|how much experience|total experience|how long (has he|in)|yoe|how experienced|seniority/], vocab: ['experience', 'experienced', 'seniority'],
        reply: { text: `I have ${yrs()} years in cybersecurity, all in security operations, starting in March 2022.`, emotion: 'happy' } },
    { id: 'history', patterns: [/career|employers|companies|work history|previous (job|role|compan)|where (has|did) he work|past (roles|jobs)|timeline|journey/], vocab: ['career', 'employers', 'history', 'previous', 'journey'],
        reply: { text: 'Three roles, all in Gurugram:', bullets: ['Bharti Airtel, Information Security Analyst, Mar 2022 to Sep 2023', 'Policybazaar, Executive, Information Security, Oct 2023 to Nov 2025', 'PB Pay, Senior Executive, Information Security, Dec 2025 to present (internal transfer within the PB Fintech Group)'], emotion: 'happy' } },
    { id: 'transfer', priority: 3, patterns: [/transfer|job hop|job change|changed (job|company)|why (did he )?(leave|change|move)|left policybazaar|switch(ed)? (job|company)/], vocab: ['transfer', 'switched'],
        reply: { text: 'Moving to PB Pay was an internal transfer within the PB Fintech Group, not a job change. I went from Policybazaar to PB Pay in December 2025 to own its security operations.', emotion: 'neutral' } },
    { id: 'pbpay', patterns: [/pb ?pay|payment aggregator|fintech/], vocab: ['pbpay', 'aggregator', 'fintech'],
        reply: { text: 'At PB Pay I own security operations:', bullets: ['Severity-based SLAs: resolution adherence 41% to 93% and response 61% to 89% in 3 months', 'Primary contact and decision-maker for the third-party SOC vendor and internal operations team', 'Active Sentinel analytics rules up 49%, triggered alerts down 23%', 'Sentinel ingestion cut 24% with no impact on SOC operations', 'Manages Trend Micro Apex One and Vision One, TrendAI ZTSA, email security and KiteCyber DLP', 'Represented the SOC in PCI DSS, ISO 27001 and RBI SAR audits'], emotion: 'excited' } },
    { id: 'policybazaar', patterns: [/policy ?bazaar|\bpb\b(?! ?pay)/], vocab: ['policybazaar'],
        reply: { text: 'At Policybazaar (Oct 2023 to Nov 2025) I monitored threats on IBM QRadar, built SIEM and UEBA use cases, owned high-priority escalations, mentored L1 analysts, ran Forcepoint and Trellix DLP, email security and zero trust access, and ran internal security audits.', emotion: 'happy' } },
    { id: 'airtel', patterns: [/airtel|bharti/], vocab: ['airtel', 'bharti'],
        reply: { text: 'At Bharti Airtel (Mar 2022 to Sep 2023) I worked in a 24/7 SOC, containing threats with Seceon SIEM, CrowdStrike, Trend Micro and Microsoft Defender alongside Zscaler, sandboxing malware, and running DLP on Forcepoint, Trellix and Microsoft Purview DLP.', emotion: 'happy' } },
    { id: 'results', priority: 1, patterns: [/achievement|impact|results|metrics|numbers|accomplish|proud|biggest win|kpi|outcome/], vocab: ['achievements', 'impact', 'results', 'metrics', 'accomplishments', 'outcome'],
        reply: { text: 'My headline results, all at PB Pay:', bullets: ['Resolution SLA adherence 41% to 93% and response 61% to 89%, within 3 months', 'Active Sentinel analytics rules up 49%, triggered alerts down 23%', 'Sentinel ingestion down 24% with no impact on SOC operations', '4 tools adopted after POCs I led', 'DocUtils, an internal app I built, is now live'], emotion: 'excited' } },
    { id: 'sla', patterns: [/\bsla|service level|mttd|mttr|response time|resolution time/], vocab: ['sla', 'mttd', 'mttr'],
        reply: { text: 'At PB Pay I lead incident response under severity-based SLAs I defined. Within 3 months, response SLA adherence rose from 61% to 89% and resolution from 41% to 93%.', emotion: 'excited' } },
    { id: 'cost', patterns: [/cost|ingestion|budget|optimi[sz]|log volume|save money|savings/], vocab: ['cost', 'ingestion', 'budget', 'optimisation', 'optimization', 'savings'],
        reply: { text: 'I fine-tuned Microsoft Sentinel log ingestion by removing duplicate logs and filtering vulnerability scan noise, cutting ingestion by 24% and reducing SIEM cost with no impact on SOC operations.', emotion: 'happy' } },
    { id: 'audits', priority: 2, patterns: [/\baudit|pci|iso ?27001|\bsar\b|system audit|compliance|regulat|\brbi\b/], vocab: ['audit', 'audits', 'compliance', 'regulatory'],
        reply: { text: 'At PB Pay I represented the SOC in PCI DSS, ISO 27001 and RBI SAR audits, directly answering auditor queries on infrastructure security and SOC controls. At Policybazaar I ran internal security audits.', emotion: 'happy' } },
    { id: 'ai', priority: 2, patterns: [/\bai\b|artificial intelligence|gen ?ai|machine learning|\bml\b|automat/], vocab: ['automation', 'automate', 'artificial'],
        reply: { text: 'At PB Pay I use AI-assisted tooling to automate recurring security reporting and speed up KQL detection development. DocUtils, my internal web app, was also developed with AI assistance.', emotion: 'excited' } },
    { id: 'stack', priority: 1, patterns: [/infrastructure security|security stack|antivirus|\bav\b|endpoint|edr|xdr|\bepp\b|proxy|swg|ztna|email security/], vocab: ['infrastructure', 'antivirus', 'endpoint', 'proxy'],
        reply: { text: 'At PB Pay I manage the security stack, from policy tuning to leadership reporting:', bullets: ['EPP/XDR: Trend Micro Apex One and Vision One', 'SWG/ZTNA: TrendAI Zero Trust Secure Access', 'Email security: Trend Micro', 'DLP: Netwrix, now KiteCyber'], emotion: 'happy' } },
    { id: 'awards', patterns: [/award|hackathon|recogni[sz]|star performer|prize|\bwon\b/], vocab: ['award', 'awards', 'hackathon', 'recognition'],
        reply: { text: 'Two awards at Policybazaar:', bullets: ['Jury Award, Hackathon 3.0, for SandFort, a malware sandboxing tool I built', 'Star Performer Award, H2 2024, for being the best performer of the period'], emotion: 'excited' } },
    { id: 'sandfort', priority: 1, patterns: [/sandfort|sand fort/], vocab: ['sandfort'],
        reply: { text: 'SandFort is an internal malware sandboxing tool I built for Policybazaar’s Hackathon 3.0, where it won the Jury Award. It automates dynamic threat analysis and reduces manual investigation time for the SOC team. It is internal, so there is no public code.', emotion: 'excited' } },
    { id: 'docutils', priority: 1, patterns: [/docutils|doc utils|document tool|document processing/], vocab: ['docutils'],
        reply: { text: 'DocUtils is an internal document-processing web app in Flask that I built and launched. It is now live at PB Pay, was developed with AI assistance, and is secured with Microsoft Entra ID single sign-on. It is internal, so there is no public code.', emotion: 'excited' } },
    { id: 'projects', patterns: [/projects?|built|side project|portfolio|what has he (made|built|created)|what have you (made|built|created)/], vocab: ['projects', 'project', 'built'],
        reply: { text: 'My flagship work:', bullets: ['Setting up the SOC at PB Pay', 'DocUtils, an internal web app now live at PB Pay', 'SandFort, a malware sandboxing tool that won the Hackathon 3.0 Jury Award'], emotion: 'happy' } },
    { id: 'github', patterns: [/github|git hub|repo|source code|open source|code samples?/], vocab: ['github', 'repository', 'repo'],
        reply: { text: 'There is no public GitHub on this site. DocUtils and SandFort are internal to my employers, so their code is not public.', emotion: 'neutral' } },
    { id: 'certs', patterns: [/certif|certs?\b|credential|training|course|az ?104|log ?360/], vocab: ['certification', 'certifications', 'certified', 'training', 'credentials'],
        reply: { text: 'One certification and two trainings:', bullets: ['Log360 Certification, ManageEngine', 'AZ-104 Microsoft Azure Administrator, training with Koenig Solutions', 'Security Operations with Microsoft Sentinel, SIEM and SOAR, training with Koenig Solutions'], emotion: 'happy' } },
    { id: 'education', patterns: [/educat|degree|universit|college|mca|bca|cgpa|gpa|graduat|masters?|bachelor|stud(y|ied)|qualification/], vocab: ['education', 'degree', 'university', 'college', 'qualification', 'graduate'],
        reply: { text: 'I have a Master of Computer Applications from RCC Institute of Information Technology, Kolkata (2020 to 2022), and a Bachelor of Computer Applications from Techno India Group, Kolkata (2017 to 2020).', emotion: 'happy' } },
    { id: 'notice', priority: 2, patterns: [/notice|availab|join(ing)?\b|when can (he|you) (start|join)|how soon|start date/], vocab: ['notice', 'available', 'availability', 'joining'],
        reply: { text: 'My notice period is 60 days.', emotion: 'happy' } },
    { id: 'availability', priority: 1, patterns: [/relocat|location|where (is he|are you|does he live|do you live|based)|based in|gurugram|gurgaon|remote|hybrid|on ?site|move to|willing to/], vocab: ['notice', 'available', 'availability', 'relocate', 'relocation', 'location', 'joining', 'gurugram', 'remote', 'hybrid'],
        reply: { text: 'I’m based in Gurugram, India.', emotion: 'happy' } },
    { id: 'targets', patterns: [/looking for|target (role|position)|what (role|position|job)|kind of role|open to|next (role|move|step)|job search/], vocab: ['looking', 'target'],
        reply: { text: 'I’m focused on security operations: running the SOC, building detections, and leading audits at PB Pay. For anything beyond my CV, use the contact section.', emotion: 'excited' } },
    { id: 'leadership', priority: 3, patterns: [/lead(ership)?|\bled\b|a team|manag(e|er|ing) (a )?team|people manag|mentor|coach|supervis|team size|direct reports|stakeholder|vendor|mssp|third.?party/], vocab: ['leadership', 'mentor', 'mentoring', 'mentored', 'stakeholder', 'supervise', 'vendor'],
        reply: { text: 'At PB Pay I’m the primary point of contact and decision-maker for the third-party SOC monitoring vendor and the internal operations team, running weekly, monthly and quarterly service reviews and directing escalations. I also presented business cases to senior leadership that led to 4 tools being adopted. At Policybazaar I mentored L1 SOC analysts.', emotion: 'happy' } },
    { id: 'strengths', patterns: [/why (should (we|i) )?hire|strength|what makes (him|you)|stand out|unique|good fit|best at|superpower|value/], vocab: ['strengths', 'strength', 'hire', 'unique'],
        reply: { text: 'Three things stand out on my CV:', bullets: ['I run a SOC to numbers: resolution SLA adherence from 41% to 93% in 3 months', 'I already do the lead job: the vendor and internal team take direction from me, and I face the auditors', 'I have worked every layer, from 24/7 analyst to owning SecOps, across SIEM, EDR/XDR, DLP, email and zero trust'], emotion: 'excited' } },
    { id: 'weakness', patterns: [/weakness|weak point|areas? (of|for) improvement|gaps?\b|downside/], vocab: ['weakness', 'weaknesses', 'improvement'],
        reply: { text: 'That isn’t something I can answer from my CV, and I won’t guess. It’s a good question to ask the real me in an interview.', emotion: 'thinking' } },
    { id: 'contact', priority: 1, patterns: [/contact|reach (him|out)|get in touch|email|phone|number|call him|message him|linkedin|talk to him|hire him|interview/], vocab: ['contact', 'email', 'phone', 'linkedin', 'interview', 'reach'],
        reply: { text: 'You can reach me directly:', bullets: ['Email: use the quick note in the Contact section', 'Phone: +91 96797 84189', 'LinkedIn: linkedin.com/in/sattwik-chakraborty-364ab3126', 'Or use the contact form, which opens your email app with a message ready to send'], emotion: 'love', action: 'contact' } },
    { id: 'cv', patterns: [/download|cv\b|resume|pdf/], vocab: ['download', 'resume'],
        reply: { text: 'Here you go. The CV download starts from the button below.', emotion: 'happy', action: 'cv' } },
    { id: 'salary', patterns: [/salary|ctc|compensation|pay(ing)? (expect|range)|expected (pay|salary)|package|lpa/], vocab: ['salary', 'compensation', 'package'],
        reply: { text: 'Salary isn’t on my site, so I won’t say here. Please ask me directly by email or phone.', emotion: 'neutral', action: 'contact' } },
    { id: 'personal', patterns: [/\bage\b|how old|married|wife|girlfriend|religion|caste|hometown|family|birthday|date of birth/], vocab: ['married', 'religion', 'birthday', 'hometown'],
        reply: { text: 'I only know my professional CV, so I can’t answer personal questions here. Ask me about my work instead!', emotion: 'neutral' } },
    { id: 'hobbies', patterns: [/hobb|free time|interests|fun fact|outside (of )?work|spare time/], vocab: ['hobbies', 'hobby', 'interests'],
        reply: { text: 'My hobbies aren’t on the site. My CV does show two tools I built: DocUtils and SandFort.', emotion: 'thinking' } },
    { id: 'languages', patterns: [/languages? (does he )?speak|speak (hindi|bengali|english)|spoken language/], vocab: ['speak', 'spoken'],
        reply: { text: 'Spoken languages aren’t on my site, so I won’t guess. Ask the real me directly.', emotion: 'thinking' } },
    { id: 'tour', priority: 4, patterns: [/tour|show me around|walk ?through|guide me|take me around|show around/], vocab: ['tour', 'walkthrough', 'guide'],
        reply: { text: 'Let’s go! I’ll stop at each section with a one-line summary.', emotion: 'excited', action: 'tour' } },
    { id: 'jd', priority: 4, patterns: [/job description|\bjd\b|match (a |my |this )?(role|job)|check (the )?fit|is he a (good )?fit|fit (for|with) (my|our|a) (role|job)/], vocab: ['description', 'match'],
        reply: { text: 'Paste the job description and I’ll check role fit, years, each skill and location against my CV, then give you a match score.', emotion: 'thinking', action: 'jd' } },
    { id: 'glance', priority: 3, patterns: [/at a glance|quick summary|tl ?dr|skim|one pager|cheat ?sheet/], vocab: ['glance', 'tldr'],
        reply: { text: 'Here’s the one-screen version of my profile.', emotion: 'happy', action: 'glance' } },
    { id: 'siem', priority: 1, patterns: [/\bsiems?\b/], vocab: ['siem'],
        reply: { text: 'I have worked on three SIEMs:', bullets: ['Microsoft Sentinel at PB Pay: analytics rules, UEBA and ingestion tuning', 'IBM QRadar at Policybazaar: threat monitoring, SIEM and UEBA use cases', 'Seceon at Bharti Airtel, in a 24/7 SOC'], emotion: 'happy' } },
    { id: 'noise', priority: 1, patterns: [/\bnois[ey]|false positives?|alert fatigue|fewer alerts/], vocab: ['noise', 'noisy', 'fatigue'],
        reply: { text: 'I treat coverage and noise as separate dials. At PB Pay I grew active Sentinel analytics rules by 49% while triggered alerts fell 23%, by tuning rules and UEBA policies and filtering out duplicate logs and scan noise.', emotion: 'excited' } },
    { id: 'skills-overview', patterns: [/^(skills|stack|tech stack|tools)$|what (skills|tools)|which tools|his stack|tech stack|toolset|technolog/], vocab: ['skills', 'stack', 'toolset', 'technologies'],
        reply: { text: 'My main tools:', bullets: ['SIEM: Microsoft Sentinel, IBM QRadar, Seceon', 'EDR/XDR: Trend Micro Apex One and Vision One, CrowdStrike, Microsoft Defender', 'Proxy and zero trust: TrendAI ZTSA, Trend Micro Web Security, Zscaler', 'DLP: KiteCyber, Netwrix, Forcepoint, Trellix, Microsoft Purview', 'Email: Trend Micro Email Security'], emotion: 'happy' } },
];
export const fallback = {
    text: 'I only know my own work, from my CV. Try asking about my experience, a security tool, my availability, or paste a job description.',
    emotion: 'sad',
};
export const suggestions = [
    'What do you do now?',
    'Have you led a team?',
    'Biggest results?',
    'Which audits have you handled?',
    'Do you know Splunk?',
    'Show me around',
    'Check a job description',
];
export function skillReply(name) {
    const s = skills.find((x) => x.name === name);
    const e = firstPerson(s.evidence);
    return /not listed|not the AZ-104 certification/.test(s.evidence) ? e : `Yes. ${e}`;
}
export function missingReply(name) {
    const m = notOnCv.find((x) => x.name === name);
    return `${m.name} isn’t on my CV, and I won’t claim it. The closest I have is ${m.closest}.`;
}
export function unknownReply(term) {
    return `“${term}” isn’t on my CV. My core areas are SOC operations, SIEM, EDR and XDR, DLP, email security, zero trust, incident response and audits, so ask me about any of those.`;
}
export const tourStops = [
    { id: 'top', text: `I’m Sattwik: ${yrs()} years in security operations, now leading SecOps at PB Pay. Below is a live threat radar. Select any blip to see how I handle it.`, emotion: 'excited' },
    { id: 'experience', text: 'From a 24/7 SOC at Airtel, to Policybazaar, to leading security operations at PB Pay.', emotion: 'happy' },
    { id: 'skills', text: 'Skills and tools: the map shows how my work connects. Select any box.', emotion: 'happy' },
    { id: 'projects', text: 'My flagship work: setting up the SOC at PB Pay, DocUtils, now live, and the award-winning SandFort.', emotion: 'excited' },
    { id: 'credentials', text: 'My credentials: a Jury Award and a Star Performer award, certifications and training, the audits I represented the SOC in, and my education.', emotion: 'happy' },
    { id: 'lab', text: 'The Lab: work the incident queue in the SOC simulator, then try the quick drills.', emotion: 'love' },
    { id: 'contact', text: 'Like what you see? Email or call me. It’s all right here.', emotion: 'love' },
];
