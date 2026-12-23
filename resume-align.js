// resume-align.js
// Deterministic job-description alignment. Pure logic: no chrome.* APIs, no
// network, no randomness. Same inputs always produce the same resume JSON.
// Imported by background.js (module service worker).
import { parseResumeText } from './resume-parse.js';
import { AMBIGUOUS_SKILL_KEYS } from './skill-lexicon.js';
import { extractJobTitle, isChromeTitle, looksLikeJobTitle } from './job-title-directory.js';
import { sanitizeCompanyName } from './company-directory.js';

const STOPWORDS = new Set(`
a about above after again against all also am an and any are as at be because been before being below
between both but by can could did do does doing down during each few for from further had has have having
he her here hers herself him himself his how i if in into is it its itself just me more most my myself no
nor not now of off on once only or other our ours ourselves out over own same she should so some such than
that the their theirs them themselves then there these they this those through to too under until up very
was we were what when where which while who whom why will with would you your yours yourself yourselves
role team teams work working works company companies job jobs position candidate candidates applicant
experience experienced years year day days week weeks month months time strong ability able help helps
including include includes new using use used across within without via etc plus bonus preferred required
requirements qualifications responsibilities benefits opportunity opportunities ideal successful excellent
great good best like well must need needs needed we're you'll you're it's don't
`.trim().split(/\s+/));

const SECTION_ZONES = [
    { zone: 'required', re: /^(requirements?|qualifications?|minimum qualifications?|basic qualifications?|must haves?|what you.?ll need|what we.?re looking for|who you are|accreditations?|skills? (?:required|needed)|skills?\s*(?:and|&)\s*(?:qualifications?|experience)|skills?,?\s*(?:experience\s*)?(?:and|&)?\s*(?:requirements?|qualifications?))\b/i },
    { zone: 'preferred', re: /^(preferred|nice to haves?|bonus|plus(?:es)?|desired|additional qualifications?)\b/i },
    {
        zone: 'skills',
        re: /^(?:(?:technical|core|key|required|relevant|top|primary)\s+)?skills?(?:\s*(?:and|&)\s*(?:tools|technologies))?(?:\s*(?:summary|snapshot))?$|^(?:core )?competenc(?:y|ies)$|^technologies$|^tech(?:nology)? stack$|^tools(?:\s*(?:and|&)\s*technologies)?$|^what you.?ll bring$|^your (?:toolkit|skills)$/i,
    },
    { zone: 'duties', re: /^(responsibilities|what you.?ll do|the role|about the role|day to day|duties|your impact)\b/i },
    { zone: 'company', re: /^(benefits|perks|compensation|about (?:us|the company|the team)|equal opportunity|why join)\b/i },
];

const ZONE_WEIGHT = { title: 2, required: 2, skills: 1.8, preferred: 1, duties: 0.8, company: 0.35, body: 0.75 };

const SKILL_ADD_LIMIT = 10;
const SKILL_TOTAL_LIMIT = 30;

const GENERIC_SKILL_TERMS = new Set([
    'programming', 'programming languages', 'google', 'computer science', 'information technology',
    'tools', 'software', 'applications', 'computers and electronics',
    'facebook', 'linkedin', 'twitter', 'instagram', 'youtube', 'tiktok', 'pinterest', 'reddit', 'whatsapp',
]);

const ALIAS_MIN_LENGTH = 3;
const ALIAS_GUARD_KEYS = new Set([...AMBIGUOUS_SKILL_KEYS, 'node', 'next', 'rest', 'nest', 'go']);
const EMPHASIS_MAX_TERMS = 12;
const EMPHASIS_SKIP_KEYS = new Set(['go', 'r', 'c', 'd', 'q']);

const ACTION_VERBS = `
led directed managed owned built architected engineered developed designed implemented deployed automated
refactored migrated optimized instrumented containerized debugged shipped launched established founded
created drove spearheaded oversaw mentored coordinated chaired mobilized delegated analyzed diagnosed
identified audited benchmarked forecasted quantified evaluated investigated isolated authored drafted
negotiated presented documented streamlined standardized resolved eliminated reduced increased accelerated
cut grew scaled improved delivered supported maintained tested reviewed trained wrote designed integrated
secured modernized restructured consolidated introduced pioneered produced initiated expanded transformed
`.trim().split(/\s+/);

const BANNED_OPENERS = [
    'responsible for', 'helped with', 'helped to', 'worked on', 'worked with', 'assisted in', 'assisted with',
    'duties included', 'tasked with', 'involved in', 'participated in', 'in charge of', 'successfully',
];

const GERUND_TO_PAST = {
    managing: 'Managed', leading: 'Led', building: 'Built', developing: 'Developed', creating: 'Created',
    maintaining: 'Maintained', designing: 'Designed', implementing: 'Implemented', supporting: 'Supported',
    coordinating: 'Coordinated', overseeing: 'Oversaw', analyzing: 'Analyzed', testing: 'Tested',
    deploying: 'Deployed', automating: 'Automated', migrating: 'Migrated', optimizing: 'Optimized',
    mentoring: 'Mentored', training: 'Trained', writing: 'Authored', reviewing: 'Reviewed',
    architecting: 'Architected', engineering: 'Engineered', owning: 'Owned', directing: 'Directed',
    driving: 'Drove', leading_: 'Led', scaling: 'Scaled', delivering: 'Delivered', launching: 'Launched',
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const PROVINCE_OR_STATE = /^(?:[A-Z]{2}|Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|Alberta|British Columbia|Manitoba|New Brunswick|Newfoundland and Labrador|Nova Scotia|Northwest Territories|Nunavut|Ontario|Prince Edward Island|Quebec|Saskatchewan|Yukon)$/;

function findPlaceInText(text) {
    const lines = String(text || '').split(/\n+/).map((line) => normalizeSpace(line)).filter(Boolean);
    for (const line of lines) {
        if (line.length > 80) continue;
        for (const part of line.split(/\s*[|·•]\s*/)) {
            const match = part.match(/^([A-Z][A-Za-z.'\- ]{1,40}),\s*([A-Z][A-Za-z.'\- ]{1,30})$/);
            if (!match) continue;
            const city = normalizeSpace(match[1]);
            const region = normalizeSpace(match[2]);
            if (!PROVINCE_OR_STATE.test(region)) continue;
            return { city, region };
        }
    }
    return null;
}

function findLabeledLocations(text) {
    const out = [];
    const lines = String(text || '').split(/\n+/).map((line) => normalizeSpace(line)).filter(Boolean);
    for (const line of lines) {
        if (line.length > 240) continue;
        const match = line.match(/^(?:locations?|work location|based in|based out of|hiring in|office)\s*[:\-–—]\s*(.+)$/i);
        if (!match) continue;
        String(match[1])
            .split(/\s*[;|·•]\s*/)
            .map((part) => normalizeSpace(part))
            .filter((part) => part && part.length <= 120)
            .forEach((part) => out.push(part));
    }
    return out;
}

function mergeLocationCandidates(...lists) {
    const out = [];
    const seen = new Set();
    lists.flat().forEach((candidate) => {
        const value = normalizeSpace(candidate);
        if (!value) return;
        const key = value.toLowerCase();
        if (seen.has(key)) return;
        seen.add(key);
        out.push(value);
    });
    return out.slice(0, 10);
}

function normalizeSpace(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
}

function normalizeTerm(text) {
    return normalizeSpace(String(text || '').toLowerCase())
        .replace(/[^a-z0-9+#./ -]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function words(text) {
    const normalized = normalizeTerm(text);
    return normalized ? normalized.split(' ').filter(Boolean) : [];
}

function stem(word) {
    if (word.length < 5) return word;
    const rules = ['ments', 'ment', 'ingly', 'edly', 'ing', 'ies', 'ers', 'er', 'ed', 'es', 'ly', 'ity', 's'];
    for (const suffix of rules) {
        if (word.length - suffix.length >= 4 && word.endsWith(suffix)) {
            let base = word.slice(0, -suffix.length);
            if (suffix === 'ies') base += 'y';
            if (base.endsWith('at') && suffix === 'ing') base += 'e';
            if (base.endsWith('iz') && suffix === 'ing') base += 'e';
            return base;
        }
    }
    return word;
}

function numbersIn(text) {
    const found = String(text || '').match(/\d[\d,.]*/g);
    if (!found) return new Set();
    return new Set(found.map((value) => value.replace(/,/g, '').replace(/\.$/, '')));
}

function escapeRegExp(text) {
    return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function phrasePresent(haystack, phrase) {
    const needle = normalizeTerm(phrase);
    if (!needle) return false;
    const hay = normalizeTerm(haystack);
    if (!hay) return false;
    const plural = /[a-z0-9]$/.test(needle) ? 's?' : '';
    const pattern = new RegExp(`(?<![a-z0-9])${escapeRegExp(needle)}${plural}(?![a-z0-9])`);
    return pattern.test(hay);
}

function caseEvidenced(text, key) {
    const raw = String(text || '');
    if (!raw || !key) return false;
    const pattern = new RegExp(`(?<![A-Za-z0-9])${escapeRegExp(key)}(?:s|es)?(?![A-Za-z0-9])`, 'gi');
    let match;
    while ((match = pattern.exec(raw))) {
        const hit = match[0];
        if (/[A-Z]/.test(hit) && hit === hit.toUpperCase()) return true;
        if (!/^[A-Z]/.test(hit)) continue;
        const before = raw.slice(0, match.index);
        if (!/(?:^|[.!?:;\n•*\-–—]|\d[.)])\s*$/.test(before)) return true;
    }
    return false;
}

function uniqueNames(list) {
    const seen = new Set();
    const out = [];
    for (const name of list) {
        const key = normalizeTerm(name);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push(name);
    }
    return out;
}

function sentencesOf(line) {    return normalizeSpace(line)
        .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
        .map((part) => part.trim())
        .filter(Boolean);
}

function detectZone(headingLine) {
    const cleaned = normalizeSpace(headingLine).replace(/[:•]+$/, '');
    if (!cleaned || cleaned.length > 100) return null;
    for (const entry of SECTION_ZONES) {
        if (entry.re.test(cleaned)) return entry.zone;
    }
    return null;
}

function looksLikeHeading(line) {
    const cleaned = normalizeSpace(line);
    if (!cleaned || cleaned.length > 48) return false;
    if (!/[a-z]/.test(cleaned)) return true;
    const letters = cleaned.replace(/[^a-zA-Z]/g, '');
    if (!letters) return false;
    const upperRatio = (cleaned.replace(/[^A-Z]/g, '').length || 0) / letters.length;
    return upperRatio > 0.7 && cleaned.split(' ').length <= 6;
}

function mergePageText(bodyText, description) {
    const body = String(bodyText || '');
    const desc = String(description || '')
        .replace(/\r/g, '')
        .split('\n')
        .map((line) => normalizeSpace(line))
        .filter(Boolean)
        .join('\n')
        .trim();
    if (!desc) return body;
    if (desc.length >= 400) return desc;
    const probe = normalizeTerm(desc).slice(0, 160);
    if (probe && normalizeTerm(body).includes(probe)) return body;
    return body ? `${body}\n${desc}` : desc;
}

function buildCompanyCandidates({ structuredData = {}, company = '', bodyText = '', pageTitle = '' } = {}) {
    const out = [];
    const seen = new Set();
    const push = (value, source) => {
        const sanitized = sanitizeCompanyName(value);
        if (!sanitized.valid) return;
        const name = sanitized.normalizedName;
        const key = sanitized.comparisonKey;
        if (!key || seen.has(key)) return;
        seen.add(key);
        out.push({ value: name, source });
    };

    if (structuredData.company) push(structuredData.company, 'jsonld');
    (Array.isArray(structuredData.companyCandidates) ? structuredData.companyCandidates : []).forEach((candidate) => {
        if (candidate && typeof candidate === 'object') push(candidate.value, candidate.source || 'page');
        else push(candidate, 'page');
    });

    const labels = String(bodyText || '').matchAll(/^(?:company|employer|organization|organisation)\s*[:\-–—]\s*(.{2,80})$/gim);
    let labelCount = 0;
    for (const match of labels) {
        if (labelCount >= 3) break;
        labelCount += 1;
        push(match[1], 'label');
    }

    const title = normalizeSpace(pageTitle);
    if (title) {
        const atSuffix = title.match(/(?:job application for|apply for|apply to)\s+.+?\s+(?:at|@)\s+(.+)$/i)
            || title.match(/\b(?:careers?|jobs)\s+at\s+(.+)$/i);
        const hiring = title.match(/^(.+?)\s+(?:is\s+)?hiring\s+/i);
        if (atSuffix) push(atSuffix[1], 'title');
        if (hiring) push(hiring[1], 'title');

        const parts = title.split(/\s*[|·•]\s*/).map((part) => part.trim()).filter(Boolean);
        if (parts.length > 1) {
            const tail = parts[parts.length - 1];
            const head = parts[0];
            const chrome = (part) => looksLikeJobTitle(part)
                || isChromeTitle(part)
                || /^(?:careers?|jobs?)$/i.test(part);
            const tailIsChrome = chrome(tail);
            const headIsChrome = chrome(head);
            if (tailIsChrome && !headIsChrome) push(head, 'title');
            else if (headIsChrome && !tailIsChrome) push(tail, 'title');
        }
    }

    if (company) push(company, 'page');
    return out.slice(0, 6);
}

function parseJobPosting({ title = '', text = '', structured = null } = {}) {
    const bodyText = String(text || '');
    const pageTitle = normalizeSpace(title);
    const structuredData = structured && typeof structured === 'object' ? structured : {};

    let company = normalizeSpace(structuredData.company || '');
    let companySource = company ? 'structured' : '';
    if (!company) {
        const labeled = bodyText.match(/^(?:company|employer|organization|organisation)\s*[:\-]\s*(.{2,80})$/im);
        if (labeled) {
            company = labeled[1];
            companySource = 'label';
        }
    }
    if (!company && pageTitle) {
        const parts = pageTitle.split(/\s*[|·•]\s*/).map((part) => part.trim()).filter(Boolean);
        if (parts.length > 1) {
            const tail = parts[parts.length - 1];
            const head = parts[0];
            const candidateCompany = looksLikeJobTitle(tail) && !looksLikeJobTitle(head) ? head : tail;
            if (candidateCompany && !looksLikeJobTitle(candidateCompany) && !isChromeTitle(candidateCompany)) {
                company = candidateCompany.slice(0, 80);
                companySource = 'title';
            }
        }
    }

    const companyCandidates = buildCompanyCandidates({ structuredData, company, bodyText, pageTitle });

    const structuredLocations = Array.isArray(structuredData.locations)
        ? structuredData.locations
            .filter((value) => typeof value === 'string')
            .map((value) => normalizeSpace(value))
            .filter(Boolean)
        : [];
    const labeledLocations = findLabeledLocations(bodyText);
    const remote = bodyText.match(/\b(fully remote|remote|hybrid|on-?site)\b/i);
    const place = findPlaceInText(bodyText);
    const fallbackLocation = place
        ? `${place.city}, ${place.region}${remote ? ` (${remote[1]})` : ''}`
        : remote
            ? remote[1]
            : '';
    const hasDeclaredLocations = structuredLocations.length > 0
        || !!normalizeSpace(structuredData.location || '')
        || labeledLocations.length > 0;
    const locationCandidates = mergeLocationCandidates(
        structuredLocations,
        structuredData.location ? [structuredData.location] : [],
        labeledLocations,
        hasDeclaredLocations || !fallbackLocation ? [] : [fallbackLocation]
    );
    const location = locationCandidates[0] || '';

    const candidates = [];
    const pushCandidate = (value, source) => {
        const clean = normalizeSpace(value);
        if (!clean) return;
        candidates.push({ value: clean, source });
    };
    if (Array.isArray(structuredData.titleCandidates)) {
        structuredData.titleCandidates.forEach((candidate) => {
            if (candidate && typeof candidate === 'object') pushCandidate(candidate.value, candidate.source || 'page');
            else pushCandidate(candidate, 'page');
        });
    }
    pushCandidate(structuredData.title, 'jsonld');
    pushCandidate(structuredData.headline, 'og');
    pushCandidate(structuredData.pageHeading, 'h1');
    pushCandidate(pageTitle, 'doc-title');
    if (Array.isArray(structuredData.headings)) {
        structuredData.headings.forEach((heading) => pushCandidate(heading, 'heading'));
    }

    const extractedTitle = extractJobTitle({
        candidates,
        company,
        locations: locationCandidates,
        text: bodyText
    });
    const jobTitle = extractedTitle.value || '';

    const recruiterMatch = bodyText.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\s*[,(]?\s*(?:recruiter|hiring manager|talent)\b/);
    const recruiterEmailMatch = bodyText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);

    return {
        title: jobTitle,
        rawTitle: extractedTitle.raw || '',
        titleSource: extractedTitle.source || 'none',
        titleConfidence: extractedTitle.confidence || 0,
        titleCandidates: extractedTitle.candidates || [],
        company,
        companySource,
        companyCandidates,
        location,
        locationCandidates,
        recruiterName: normalizeSpace(structuredData.recruiterName || (recruiterMatch ? recruiterMatch[1] : '')),
        recruiterEmail: normalizeSpace(structuredData.recruiterEmail || (recruiterEmailMatch ? recruiterEmailMatch[0] : '')),
        text: bodyText,
        structured: structuredData,
    };
}

function buildKeywordModel(jd, lexicon) {
    const terms = new Map();
    const lines = String(jd.text || '').split(/\n+/).map((line) => line.trim()).filter(Boolean);

    const addTerm = (name, weight, zone, options = {}) => {
        const key = normalizeTerm(name);
        if (!key) return;
        const existing = terms.get(key);
        if (existing) {
            existing.weight = Math.max(existing.weight, weight);
            if (zone === 'required' || zone === 'skills') existing.required = true;
            if (zone === 'preferred') existing.preferred = true;
            if (options.skill) existing.skill = true;
            return;
        }
        terms.set(key, {
            key,
            name: normalizeSpace(name),
            weight,
            required: zone === 'required' || zone === 'skills',
            preferred: zone === 'preferred',
            skill: !!options.skill,
        });
    };

    if (jd.title) addTerm(jd.title, ZONE_WEIGHT.title, 'title');

    let zone = 'body';
    const phraseCounts = new Map();
    for (const line of lines) {
        const headingZone = detectZone(line);
        if (headingZone) {
            zone = headingZone;
            continue;
        }
        if (looksLikeHeading(line) && line.length <= 32) continue;

        const zoneWeight = ZONE_WEIGHT[zone] || ZONE_WEIGHT.body;
        const matches = matchSkills(line, lexicon);
        for (const match of matches) {
            if (GENERIC_SKILL_TERMS.has(normalizeTerm(match.name))) continue;
            addTerm(match.name, zoneWeight * (match.hot ? 1.15 : 1), zone, { skill: true });
        }

        for (const sentence of sentencesOf(line)) {
            const rawTokens = words(sentence);
            const tokens = rawTokens.filter((token) => token.length > 2 && !STOPWORDS.has(token));
            if (!tokens.length) continue;
            const counts = new Map();
            for (const token of tokens) counts.set(token, (counts.get(token) || 0) + 1);
            for (const [token, count] of counts) {
                if (count < 2 && tokens.length > 40) continue;
                if (ACTION_VERBS.includes(token)) continue;
                addTerm(token, zoneWeight * (0.35 + Math.min(count, 3) * 0.08), zone);
            }

            const phraseTokens = rawTokens.map((token) => (
                token.length > 2 && !STOPWORDS.has(token) && !ACTION_VERBS.includes(token) ? token : ''
            ));
            for (let size = 2; size <= 3; size++) {
                for (let start = 0; start + size <= phraseTokens.length; start++) {
                    const windowTokens = phraseTokens.slice(start, start + size);
                    if (windowTokens.some((token) => !token)) continue;
                    const key = windowTokens.join(' ');
                    const info = phraseCounts.get(key) || { count: 0, maxWeight: 0, zone };
                    info.count += 1;
                    if (zoneWeight > info.maxWeight) {
                        info.maxWeight = zoneWeight;
                        info.zone = zone;
                    }
                    phraseCounts.set(key, info);
                }
            }
        }
    }

    const phraseLeads = new Set([
        'run', 'runs', 'build', 'builds', 'design', 'designs', 'develop', 'develops', 'manage', 'manages',
        'lead', 'leads', 'create', 'creates', 'maintain', 'maintains', 'support', 'supports', 'write', 'writes',
        'operate', 'operates', 'deploy', 'deploys', 'implement', 'implements', 'monitor', 'monitors',
        'collaborate', 'collaborates', 'partner', 'partners', 'own', 'owns', 'drive', 'drives', 'test', 'tests',
        'review', 'reviews'
    ]);

    for (const [key, info] of phraseCounts) {
        if (info.count < 2 && info.maxWeight < 2) continue;
        if (info.count < 2 && phraseLeads.has(key.split(' ')[0])) continue;
        if (terms.has(key) || GENERIC_SKILL_TERMS.has(key)) continue;
        const weight = info.maxWeight * Math.min(1, 0.5 + 0.15 * info.count);
        addTerm(key, weight, info.zone);
    }

    const merged = new Map();
    for (const term of terms.values()) {
        const skill = matchesExactSkill(term.name, lexicon);
        if (skill) {
            term.name = skill.name;
            term.aliases = skill.aliases || [];
        }
        const key = normalizeTerm(term.name);
        if (!key) continue;
        const existing = merged.get(key);
        if (!existing) {
            merged.set(key, term);
            continue;
        }
        existing.weight = Math.max(existing.weight, term.weight);
        existing.required = existing.required || term.required;
        existing.preferred = existing.preferred || term.preferred;
        existing.skill = existing.skill || term.skill;
        if (!existing.aliases && term.aliases) existing.aliases = term.aliases;
    }

    const all = [...merged.values()].sort((a, b) => b.weight - a.weight);
    return {
        terms: all,
        required: all.filter((term) => term.required),
        preferred: all.filter((term) => term.preferred && !term.required),
        other: all.filter((term) => !term.required && !term.preferred),
    };
}

function matchesExactSkill(name, lexicon) {
    if (!lexicon || !Array.isArray(lexicon.terms)) return null;
    const key = normalizeTerm(name);
    if (!key) return null;
    const index = getLexiconIndex(lexicon);
    return index.byTerm.get(key) || null;
}

let cachedLexiconRef = null;
let cachedLexiconIndex = null;

function getLexiconIndex(lexicon) {
    if (cachedLexiconRef === lexicon && cachedLexiconIndex) return cachedLexiconIndex;
    const byTerm = new Map();
    for (const term of lexicon?.terms || []) {
        const name = normalizeTerm(term.name);
        if (name && !byTerm.has(name)) byTerm.set(name, term);
        for (const alias of term.aliases || []) {
            const key = normalizeTerm(alias);
            if (key && !byTerm.has(key)) byTerm.set(key, term);
        }
    }
    cachedLexiconRef = lexicon;
    cachedLexiconIndex = { byTerm };
    return cachedLexiconIndex;
}

function matchSkills(text, lexicon) {
    const index = getLexiconIndex(lexicon || { terms: [] });
    const tokens = words(text);
    if (!tokens.length) return [];
    const found = new Map();
    for (let size = 1; size <= 4; size++) {
        for (let start = 0; start + size <= tokens.length; start++) {
            const key = tokens.slice(start, start + size).join(' ');
            const term = index.byTerm.get(key);
            if (!term) continue;
            if (AMBIGUOUS_SKILL_KEYS.has(key) && !caseEvidenced(text, key)) continue;
            if (!found.has(term.name)) found.set(term.name, { name: term.name, hot: !!term.hot });
        }
    }
    return [...found.values()];
}

function textIndex(text) {
    const raw = String(text || '');
    const normalized = normalizeTerm(raw);
    const tokens = normalized ? normalized.split(' ').filter(Boolean) : [];
    return {
        raw,
        normalized,
        tokenSet: new Set(tokens),
        stems: new Set(tokens.map(stem)),
        numbers: numbersIn(raw)
    };
}

function buildProfileIndex(profile) {
    const chunks = [];
    const walk = (value) => {
        if (typeof value === 'string') chunks.push(value);
        else if (Array.isArray(value)) value.forEach(walk);
        else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    walk(profile);
    const text = chunks.join('\n');
    return { ...textIndex(text), text };
}

const COMPILED_TERM_CACHE = new WeakMap();

function compileTerm(term) {
    if (term && typeof term === 'object' && COMPILED_TERM_CACHE.has(term)) return COMPILED_TERM_CACHE.get(term);
    const names = [];
    const seen = new Set();
    const values = [term && term.name, ...((term && term.aliases) || [])];
    for (const value of values) {
        const key = normalizeTerm(value);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const plural = /[a-z0-9]$/.test(key) ? 's?' : '';
        const plainWord = /^[a-z0-9]+$/.test(key);
        names.push({
            key,
            ambiguous: AMBIGUOUS_SKILL_KEYS.has(key),
            pattern: new RegExp(`(?<![a-z0-9])${escapeRegExp(key)}${plural}(?![a-z0-9])`),
            stemmed: plainWord ? stem(key) : ''
        });
    }
    const compiled = { term, names, key: normalizeTerm(term && term.name) };
    if (term && typeof term === 'object') COMPILED_TERM_CACHE.set(term, compiled);
    return compiled;
}

function compileModel(model) {
    return ((model && model.terms) || []).map(compileTerm);
}

function nameMatchesIndex(index, compiledName) {
    if (compiledName.ambiguous && !caseEvidenced(index.raw, compiledName.key)) return false;
    if (compiledName.pattern.test(index.normalized)) return true;
    if (compiledName.stemmed && compiledName.stemmed !== compiledName.key && index.stems.has(compiledName.stemmed)) return true;
    return false;
}

function termMatchesIndex(compiled, index) {
    return compiled.names.some((name) => nameMatchesIndex(index, name));
}

function termPresent(term, profileIndex) {
    if (!profileIndex) return false;
    const index = profileIndex.normalized !== undefined ? profileIndex : textIndex(profileIndex.text || '');
    return termMatchesIndex(compileTerm(term), index);
}

function buildAliasMatcher(model) {
    const byKey = new Map();
    const aliases = [];
    for (const term of (model && model.terms) || []) {
        if (!term.skill) continue;
        const canonicalKey = normalizeTerm(term.name);
        for (const alias of term.aliases || []) {
            const key = normalizeTerm(alias);
            if (!key || key === canonicalKey || key.length < ALIAS_MIN_LENGTH) continue;
            if (ALIAS_GUARD_KEYS.has(key) || byKey.has(key)) continue;
            byKey.set(key, { canonical: term.name, canonicalKey });
            aliases.push({ key, alias: normalizeSpace(alias) });
        }
    }
    if (!aliases.length) return null;
    aliases.sort((a, b) => b.alias.length - a.alias.length || a.key.localeCompare(b.key));
    const pattern = new RegExp(
        `(?<![A-Za-z0-9])(?:${aliases.map((entry) => escapeRegExp(entry.alias)).join('|')})(?![A-Za-z0-9])`,
        'gi'
    );
    return { pattern, byKey };
}

function alignAliasesInText(text, matcher) {
    const source = String(text || '');
    if (!matcher || !source) return { text: source, aligned: [] };
    matcher.pattern.lastIndex = 0;
    const aligned = [];
    const output = source.replace(matcher.pattern, (match) => {
        const rule = matcher.byKey.get(normalizeTerm(match));
        if (!rule) return match;
        aligned.push(rule.canonical);
        return rule.canonical;
    });
    return { text: output, aligned };
}

function applyJobFields(resume, jd) {
    const fields = [];
    if (jd.title) {
        resume.subtitle = jd.title;
        resume.position = jd.title;
        fields.push('position');
    }
    if (jd.location) {
        resume.location = jd.location;
        fields.push('location');
        if (typeof resume.contact === 'string' && resume.contact) {
            const segments = resume.contact.split('|').map((part) => part.trim()).filter(Boolean);
            const preserved = segments.filter((part) => !/^[A-Z][a-zA-Z.\- ]+(?:,\s*[A-Z]{2})?$/.test(part) && !/remote|hybrid|on-?site/i.test(part));
            resume.contact = [jd.location, ...preserved].join(' | ');
        }
    }
    if (jd.company) {
        resume.company = jd.company;
        fields.push('company');
    }
    if (jd.recruiterName) {
        resume.recruiterName = jd.recruiterName;
        fields.push('recruiterName');
    }
    if (jd.recruiterEmail) {
        resume.recruiterEmail = jd.recruiterEmail;
        fields.push('recruiterEmail');
    }
    return fields;
}

function alignSkills(resume, profileIndex, model, lexicon, { allowUnverified = false } = {}) {
    const groups = Array.isArray(resume.skillGroups) ? resume.skillGroups : [];
    const groupItems = groups.flatMap((group) => {
        if (!group || typeof group !== 'object') return [];
        const items = group.items || group.skills || group.values;
        return Array.isArray(items) ? items.filter((item) => typeof item === 'string' && item.trim()) : [];
    });
    const original = (Array.isArray(resume.skills) ? resume.skills.filter((skill) => typeof skill === 'string' && skill.trim()) : []);
    const sourceSkills = original.length ? original : groupItems;
    const entries = [];
    const byKey = new Map();
    let deduped = 0;

    const jdWeight = (key) => {
        const hit = model.terms.find((term) => term.key === key);
        return hit ? hit.weight : 0;
    };

    const canonicalKey = (skill) => {
        const match = matchesExactSkill(skill, lexicon);
        return normalizeTerm(match ? match.name : skill);
    };

    const containsPhrase = (haystack, needle) => (
        !!needle && new RegExp(`(?<![a-z0-9])${escapeRegExp(needle)}(?![a-z0-9])`).test(haystack)
    );

    const addEntry = (key, name, weight) => {
        if (!key || key.length < 2) return null;
        const existing = byKey.get(key);
        if (existing) {
            deduped++;
            existing.weight = Math.max(existing.weight, weight);
            return null;
        }
        const entry = { key, name: normalizeSpace(name), weight, index: entries.length };
        byKey.set(key, entry);
        entries.push(entry);
        return entry;
    };

    for (const skill of sourceSkills) {
        const match = matchesExactSkill(skill, lexicon);
        const key = normalizeTerm(match ? match.name : skill);
        const weight = jdWeight(key);
        addEntry(key, weight > 0 && match ? match.name : skill, weight);
    }

    const coveredBy = (key) => entries.find((entry) => (
        containsPhrase(entry.key, key) || containsPhrase(key, entry.key)
    ));

    const added = [];
    const unverified = [];
    const skippedNoEvidence = [];
    for (const term of model.terms) {
        if (!term.skill) continue;
        const key = normalizeTerm(term.name);
        if (!key || key.length < 2 || byKey.has(key)) continue;
        const covered = coveredBy(key);
        if (covered) {
            covered.weight = Math.max(covered.weight, term.weight);
            continue;
        }
        const evidenced = termPresent(term, profileIndex);
        if (!evidenced && !allowUnverified) {
            if (skippedNoEvidence.length < 8) skippedNoEvidence.push(term.name);
            continue;
        }
        if (added.length >= SKILL_ADD_LIMIT) continue;
        if (!addEntry(key, term.name, term.weight)) continue;
        added.push(term.name);
        if (!evidenced) unverified.push(term.name);
    }

    const orderedEntries = [...entries]
        .sort((a, b) => (b.weight - a.weight) || (a.index - b.index))
        .slice(0, SKILL_TOTAL_LIMIT);
    const ordered = orderedEntries.map((entry) => entry.name);

    resume.skills = ordered;

    if (groups.length) {
        const finalByKey = new Map(orderedEntries.map((entry) => [entry.key, entry]));
        const used = new Set();
        const nextGroups = [];
        for (const group of groups) {
            if (!group || typeof group !== 'object') continue;
            const items = group.items || group.skills || group.values;
            if (!Array.isArray(items)) continue;
            const kept = [];
            for (const item of items) {
                if (typeof item !== 'string') continue;
                const key = canonicalKey(item);
                const entry = finalByKey.get(key);
                if (!entry || used.has(key)) continue;
                used.add(key);
                kept.push(entry.name);
            }
            if (kept.length) nextGroups.push({ ...group, items: kept });
        }
        const leftovers = orderedEntries.filter((entry) => !used.has(entry.key)).map((entry) => entry.name);
        if (leftovers.length) {
            const target = nextGroups.find((group) => /^(?:core(?: skills)?|additional|other)$/i.test(normalizeSpace(group.label || group.name || '')));
            if (target) target.items = [...target.items, ...leftovers];
            else nextGroups.push({ label: 'Core Skills', items: leftovers });
        }
        resume.skillGroups = nextGroups;
    }

    return { added, deduped, skippedNoEvidence, unverified, masterCount: sourceSkills.length };
}

function fixBulletOpener(text) {
    let bullet = normalizeSpace(text);
    if (!bullet) return bullet;
    const lower = bullet.toLowerCase();
    for (const opener of BANNED_OPENERS) {
        if (!lower.startsWith(opener)) continue;
        let rest = bullet.slice(opener.length).replace(/^[\s:,-]+/, '');
        const firstWord = rest.split(' ')[0] || '';
        const past = GERUND_TO_PAST[firstWord.toLowerCase()];
        if (past) rest = `${past}${rest.slice(firstWord.length)}`;
        bullet = rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : '';
        break;
    }
    return bullet;
}

function trimBullet(text, limit) {
    const bullet = normalizeSpace(text);
    if (bullet.length <= limit) return { text: bullet, trimmed: false };
    const keptNumbers = numbersIn(bullet);
    const boundaries = [
        ', by ', ', which ', ', reducing ', ', cutting ', ', improving ', ', increasing ',
        ', while ', ' while ', ', using ', ', via ', ', driving ',
        ' to drive ', ' to cut ', ' to reduce ', '; ', ', '
    ];
    let best = '';
    for (const boundary of boundaries) {
        let index = bullet.indexOf(boundary, Math.floor(limit * 0.55));
        while (index !== -1 && index < limit) {
            const candidate = bullet.slice(0, index).trim().replace(/[,;]$/, '');
            const droppedNumbers = [...keptNumbers].filter((value) => !numbersIn(candidate).has(value));
            if (candidate.length >= 50 && droppedNumbers.length === 0 && candidate.split(' ').length > 5) {
                if (candidate.length > best.length) best = candidate;
            }
            index = bullet.indexOf(boundary, index + 1);
        }
    }
    if (best) return { text: /[.!?]$/.test(best) ? best : `${best}.`, trimmed: true };
    return { text: bullet, trimmed: false };
}

function bulletBaseScore(text, index) {
    const metric = index && index.numbers.size ? 1.6 : 0;
    const firstWord = (String(text || '').trim().split(/\s+/)[0] || '').toLowerCase();
    const verb = ACTION_VERBS.includes(firstWord) ? 1 : 0;
    const length = String(text || '').length;
    const lengthScore = length <= 120 ? 0.5 : (length > 170 ? -1 : 0);
    return metric + verb + lengthScore;
}

function analyzeBullet(point, compiledModel) {
    const index = textIndex(point);
    const matches = [];
    for (const compiled of compiledModel) {
        if (termMatchesIndex(compiled, index)) matches.push(compiled.term);
    }
    const base = bulletBaseScore(point, index);
    const standalone = base + matches.reduce((sum, term) => sum + term.weight, 0) * 1.2;
    return { index, matches, base, standalone };
}

function compareStandalone(a, b) {
    return (b.standalone - a.standalone) || (a.pointIndex - b.pointIndex);
}

function alignEntries(entries, model, profileIndex, { limit, maxBullets, compiledModel, aliasMatcher }) {
    if (!Array.isArray(entries)) return { entries, dropped: 0, trimmed: 0, reordered: 0, alignedTerms: [] };
    const compiled = compiledModel || compileModel(model);
    const plans = [];
    const planByIndex = new Map();
    let budget = 0;

    entries.forEach((entry, entryIndex) => {
        if (!entry || typeof entry !== 'object') return;
        const points = Array.isArray(entry.points) ? entry.points.filter((point) => typeof point === 'string' && point.trim()) : [];
        if (!points.length) return;
        const items = points.map((point, pointIndex) => ({
            point,
            pointIndex,
            ...analyzeBullet(point, compiled),
            chosen: false
        }));
        const plan = { entryIndex, entry, points, items, cap: Math.min(points.length, maxBullets + 1), chosen: [] };
        plans.push(plan);
        planByIndex.set(entryIndex, plan);
        budget += Math.min(points.length, maxBullets);
    });

    const covered = new Map();
    const markCovered = (item) => {
        for (const term of item.matches) {
            const key = normalizeTerm(term.name);
            covered.set(key, (covered.get(key) || 0) + 1);
        }
    };
    for (const plan of plans) {
        const best = [...plan.items].sort(compareStandalone)[0];
        if (!best) continue;
        best.chosen = true;
        plan.chosen.push(best);
        markCovered(best);
    }

    let selected = plans.length;
    while (selected < budget) {
        let best = null;
        let bestPlan = null;
        let bestGain = -Infinity;
        for (const plan of plans) {
            if (plan.chosen.length >= plan.cap) continue;
            for (const item of plan.items) {
                if (item.chosen) continue;
                let gain = item.base;
                for (const term of item.matches) {
                    const key = normalizeTerm(term.name);
                    const factor = covered.has(key) ? 0.25 : 1;
                    gain += term.weight * factor * 1.2;
                }
                const better = !best
                    || gain > bestGain + 1e-9
                    || (Math.abs(gain - bestGain) <= 1e-9 && item.standalone > best.standalone + 1e-9);
                if (!better) continue;
                best = item;
                bestPlan = plan;
                bestGain = gain;
            }
        }
        if (!best || !bestPlan) break;
        best.chosen = true;
        bestPlan.chosen.push(best);
        markCovered(best);
        selected += 1;
    }

    let dropped = 0;
    let trimmed = 0;
    let reordered = 0;
    const alignedTerms = [];
    const alignedSet = new Set();

    const output = entries.map((entry, entryIndex) => {
        const plan = planByIndex.get(entryIndex);
        if (!plan) return entry;
        const ordered = [...plan.chosen].sort((a, b) => (
            (b.standalone - a.standalone) || (a.pointIndex - b.pointIndex)
        ));
        if (ordered.some((item, index) => item.pointIndex !== index)) reordered += 1;
        const rebuilt = [];
        for (const item of ordered) {
            const fixed = fixBulletOpener(item.point);
            if (!fixed) continue;
            const aligned = alignAliasesInText(fixed, aliasMatcher);
            for (const name of aligned.aligned) {
                if (alignedSet.has(name)) continue;
                alignedSet.add(name);
                alignedTerms.push(name);
            }
            const { text, trimmed: wasTrimmed } = trimBullet(aligned.text, limit);
            if (wasTrimmed) trimmed += 1;
            if (text) rebuilt.push(text);
        }
        dropped += plan.points.length - rebuilt.length;
        return { ...entry, points: rebuilt };
    });

    return { entries: output, dropped, trimmed, reordered, alignedTerms };
}

function buildSummary(resume, model, profileIndex, jd) {
    if (typeof resume.summary === 'string' && resume.summary.trim()) return resume.summary;
    const matched = model.required.filter((term) => termPresent(term, profileIndex)).slice(0, 3).map((term) => term.name);
    if (!matched.length) return '';
    const role = jd.title || resume.position || 'Professional';
    return `${role} with hands-on delivery across ${matched.join(', ')}. Focused on shipping measurable outcomes and working closely with cross-functional teams.`;
}

function prepareSourceBullet(point, aliasMatcher) {
    const fixed = fixBulletOpener(point);
    return aliasMatcher ? alignAliasesInText(fixed, aliasMatcher).text : fixed;
}

function bulletTracesTo(output, sourcePoint, aliasMatcher) {
    const base = normalizeSpace(prepareSourceBullet(sourcePoint, aliasMatcher));
    const out = normalizeSpace(output);
    if (!base) return !out;
    if (out === base) return true;
    const outCore = out.replace(/[.!?]+$/, '');
    const baseCore = base.replace(/[.!?]+$/, '');
    if (!outCore) return false;
    if (outCore === baseCore) return true;
    if (!baseCore.startsWith(outCore)) return false;
    return outCore.length === baseCore.length || !/[A-Za-z0-9]/.test(baseCore.charAt(outCore.length));
}

function collectEmphasis(resume, model) {
    const texts = [];
    if (typeof resume.summary === 'string' && resume.summary.trim()) texts.push(resume.summary);
    for (const section of ['experience', 'projects']) {
        for (const entry of Array.isArray(resume[section]) ? resume[section] : []) {
            if (!entry || !Array.isArray(entry.points)) continue;
            for (const point of entry.points) {
                if (typeof point === 'string' && point.trim()) texts.push(point);
            }
        }
    }
    if (!texts.length) return [];
    const index = textIndex(texts.join('\n'));
    const seen = new Set();
    const out = [];
    const terms = [...((model && model.terms) || [])].sort((a, b) => b.weight - a.weight);
    for (const term of terms) {
        if (!term.skill || term.weight < 1) continue;
        const key = normalizeTerm(term.name);
        if (!key || key.length < 2 || seen.has(key)) continue;
        if (GENERIC_SKILL_TERMS.has(key) || EMPHASIS_SKIP_KEYS.has(key) || AMBIGUOUS_SKILL_KEYS.has(key)) continue;
        const compiled = compileTerm(term);
        if (!compiled.names.length || !nameMatchesIndex(index, compiled.names[0])) continue;
        seen.add(key);
        out.push(term.name);
        if (out.length >= EMPHASIS_MAX_TERMS) break;
    }
    return out;
}

function verifyAlignedResume(source, aligned, styleConfig, lexicon, { allowUnverifiedSkills = false, aliasMatcher = null } = {}) {
    const allowedNumbers = numbersIn(JSON.stringify(source || {}));
    const sourceText = JSON.stringify(source || {});
    const issues = [];
    const revert = (label) => issues.push(label);

    const checkText = (text, label) => {
        for (const value of numbersIn(text)) {
            if (!allowedNumbers.has(value)) {
                revert(label);
                return false;
            }
        }
        return true;
    };

    const sections = ['experience', 'projects', 'teaching', 'service'];
    for (const section of sections) {
        if (!Array.isArray(aligned[section])) continue;
        const sourceEntries = Array.isArray(source[section]) ? source[section] : [];
        aligned[section].forEach((entry, entryIndex) => {
            if (!entry || !Array.isArray(entry.points)) return;
            const sourcePoints = Array.isArray(sourceEntries[entryIndex] && sourceEntries[entryIndex].points)
                ? sourceEntries[entryIndex].points.filter((point) => typeof point === 'string')
                : [];
            const badPoint = entry.points.find((point) => {
                if (!checkText(point, `${section}[${entryIndex}]`)) return true;
                if (sourcePoints.some((sourcePoint) => bulletTracesTo(point, sourcePoint, aliasMatcher))) return false;
                revert(`${section}[${entryIndex}]`);
                return true;
            });
            if (badPoint) entry.points = sourcePoints;
        });
    }

    if (Array.isArray(aligned.skills) && !allowUnverifiedSkills) {
        aligned.skills = aligned.skills.filter((skill) => {
            const match = matchesExactSkill(skill, lexicon);
            const key = normalizeTerm(match ? match.name : skill);
            const present = AMBIGUOUS_SKILL_KEYS.has(key)
                ? caseEvidenced(sourceText, key)
                : (phrasePresent(sourceText, skill)
                    || (match ? [match.name, ...(match.aliases || [])].some((value) => phrasePresent(sourceText, value)) : false));
            if (!present) issues.push(`skill:${skill}`);
            return present;
        });
    }

    if (typeof aligned.summary === 'string' && aligned.summary) checkText(aligned.summary, 'summary');
    if (typeof aligned.subtitle === 'string') checkText(aligned.subtitle, 'subtitle');
    if (typeof aligned.position === 'string') checkText(aligned.position, 'position');
    if (typeof aligned.location === 'string') checkText(aligned.location, 'location');

    if (issues.length) {
        aligned.alignmentWarnings = [...new Set(issues)].slice(0, 8);
    }
    return { resume: aligned, issues: aligned.alignmentWarnings || [] };
}

function alignResumeJson(profile, jd, options = {}) {
    const source = profile && typeof profile === 'object' ? profile : {};
    const resume = JSON.parse(JSON.stringify(source));
    const lexicon = options.lexicon || { terms: [] };
    const styleConfig = options.styleConfig || { layout: 'pocketresume' };
    const maxBullets = styleConfig.layout === 'academic-cv' ? 5 : 3;
    const limit = styleConfig.layout === 'academic-cv' ? 170 : (styleConfig.layout === 'deedy' ? 130 : 120);

    const model = buildKeywordModel(jd, lexicon);
    const compiledModel = compileModel(model);
    const aliasMatcher = buildAliasMatcher(model);
    const profileIndex = buildProfileIndex(source);
    const fieldsApplied = applyJobFields(resume, jd);
    const skillsResult = alignSkills(resume, profileIndex, model, lexicon, { allowUnverified: !!options.allowUnverifiedSkills });
    const skillsAdded = skillsResult.added;

    const experienceResult = alignEntries(resume.experience, model, profileIndex, { limit, maxBullets, compiledModel, aliasMatcher });
    resume.experience = experienceResult.entries;
    const projectResult = alignEntries(resume.projects, model, profileIndex, { limit, maxBullets: Math.max(2, maxBullets - 1), compiledModel, aliasMatcher });
    resume.projects = projectResult.entries;

    if (options.generateSummary) {
        const summary = buildSummary(resume, model, profileIndex, jd);
        if (summary) resume.summary = summary;
    }

    const verified = verifyAlignedResume(source, resume, styleConfig, lexicon, {
        allowUnverifiedSkills: !!options.allowUnverifiedSkills,
        aliasMatcher
    });
    resume.emphasis = collectEmphasis(verified.resume, model);

    const matched = uniqueNames(model.required
        .filter((term) => termPresent(term, profileIndex) && (term.skill || term.weight >= 1.4))
        .map((term) => term.name))
        .slice(0, 12);
    const missingRequired = uniqueNames(model.required
        .filter((term) => !termPresent(term, profileIndex) && (term.skill || term.weight >= 1.4))
        .map((term) => term.name))
        .slice(0, 10);
    const missingPreferred = uniqueNames(model.preferred
        .filter((term) => !termPresent(term, profileIndex))
        .map((term) => term.name))
        .slice(0, 6);

    const scoreTerms = model.required.filter((term) => term.skill || term.weight >= 1.4);
    const totalWeight = scoreTerms.reduce((sum, term) => sum + term.weight, 0);
    const matchedWeight = scoreTerms.reduce((sum, term) => (
        termPresent(term, profileIndex) ? sum + term.weight : sum
    ), 0);
    const score = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100) : 0;

    const jdSkillCount = model.terms.filter((term) => term.skill).length;
    const jdWarnings = jdSkillCount ? [] : ['No skill keywords found on the page — make sure the posting is open and fully loaded.'];

    return {
        resume: verified.resume,
        report: {
            score,
            matched,
            missingRequired,
            missingPreferred,
            skillsAdded,
            skillsAddedUnverified: skillsResult.unverified,
            skillsDeduped: skillsResult.deduped,
            skillsSkippedNoEvidence: skillsResult.skippedNoEvidence,
            masterSkillCount: skillsResult.masterCount,
            bulletsDropped: experienceResult.dropped + projectResult.dropped,
            bulletsTrimmed: experienceResult.trimmed + projectResult.trimmed,
            bulletsReordered: experienceResult.reordered + projectResult.reordered,
            termsAligned: uniqueNames([...experienceResult.alignedTerms, ...projectResult.alignedTerms]),
            emphasis: resume.emphasis,
            emphasisCount: resume.emphasis.length,
            fieldsApplied,
            jdTitle: jd.title,
            company: jd.company,
            location: jd.location,
            requiredCount: model.required.length,
            jdSkillCount,
            jdWarnings,
            warnings: verified.issues,
        },
    };
}

function buildCoverLetterFromTemplate(template, context = {}) {
    const greeting = normalizeSpace(template?.greeting || 'Dear Hiring Manager,');
    const signOff = normalizeSpace(template?.signOff || 'Sincerely,');
    const recipient = normalizeSpace(context.recipientName || '');
    const company = normalizeSpace(context.company || '');
    const role = normalizeSpace(context.role || '');

    const fill = (value) => normalizeSpace(String(value || '')
        .replace(/\{\{\s*company\s*\}\}/gi, company)
        .replace(/\{\{\s*role\s*\}\}/gi, role)
        .replace(/\{\{\s*recipient\s*\}\}/gi, recipient));

    const filledGreeting = greeting.includes('{{recipient}}')
        ? (recipient ? fill(greeting) : greeting.replace(/\{\{\s*recipient\s*\}\}/gi, 'Hiring Manager'))
        : (recipient ? `Dear ${recipient},` : greeting);

    const paragraphs = String(template?.body || '')
        .replace(/\r/g, '')
        .split(/\n\s*\n/)
        .map((paragraph) => fill(paragraph))
        .filter(Boolean);

    if (!paragraphs.length) return null;

    const opening = paragraphs[0];
    const closing = paragraphs.length > 2 ? paragraphs[paragraphs.length - 1] : '';
    const middle = paragraphs.length > 2 ? paragraphs.slice(1, -1) : paragraphs.slice(1);

    const now = context.date instanceof Date ? context.date : new Date();
    const date = `${MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;

    return {
        applicant_name: context.applicantName || '',
        applicant_contact: context.applicantContact || '',
        date,
        recipient_name: recipient || '',
        recipient_title: '',
        company_name: company,
        company_address: '',
        greeting: filledGreeting,
        opening_paragraph: opening,
        body_paragraphs: middle,
        closing_paragraph: closing,
        sign_off: signOff,
    };
}

export {
    STOPWORDS,
    ACTION_VERBS,
    BANNED_OPENERS,
    normalizeTerm,
    normalizeSpace,
    numbersIn,
    stem,
    parseJobPosting,
    buildKeywordModel,
    buildProfileIndex,
    mergePageText,
    alignResumeJson,
    verifyAlignedResume,
    parseResumeText,
    buildCoverLetterFromTemplate,
    fixBulletOpener,
    trimBullet,
};
