// job-cards.js — the job cards on a listing page (search results, a company's
// openings list). Every card carries its title, company and location plus its
// position in the viewport, so the review dialog can follow what is on screen.

import { cleanJobTitleCandidate, isChromeTitle } from './job-title-directory.js';
import { sanitizeCompanyName } from './company-directory.js';
import { sanitizeLocation } from './job-location-directory.js';

const MAX_CARDS = 60;
const MIN_LISTING_CARDS = 2;
const MAX_CARD_LINES = 10;
const BADGE_LINE = /^(?:easily apply|apply easily|hiring urgently|hiring multiple candidates|urgent|new|featured|sponsored|promoted|ad|top employer|responsive employer|remote interview|snapshot|hot|featured job)$/i;
const SALARY_LINE = /\$\s?\d[\d,.]*\s*(?:-|–|—|to)\s*\$\s?\d[\d,.]*|\$\s?\d[\d,.]*\s*(?:an?|per)\s*(?:hour|hr|year|yr|month|week|day)|(?:hourly|annual|yearly|monthly)\s*(?:salary|pay)|\b\d+\s*k\s*(?:-|–|—)\s*\d+\s*k\b/i;
const EMPLOYMENT_LINE = /^(?:full[-\s]?time|part[-\s]?time|contract|temporary|temp|permanent|internship|freelance|casual|seasonal|apprenticeship|volunteer|per\s+diem)(?:\s*[|·•\-–—,].*)?$/i;
const DATE_LINE = /^(?:just posted|today|yesterday|\d+\s*(?:hours?|days?|weeks?|months?)\s*ago|posted\s+.+|new)$/i;
const SCHEDULE_LINE = /^(?:weekends?|nights?|weekends?\s+as\s+needed|extended\s+hours|day\s+shift|night\s+shift|evenings?|mornings?|overnight|rotating|split\s+shift|flexible\s+hours?|overtime|on\s+call|monday\s+to\s+friday|\d+\s+hours?\s+shift)(?:\s+as\s+needed)?$/i;
const LEGAL_TAIL = /\b(?:inc|llc|ltd|corp|co|plc|gmbh|s\.?a\.?|n\.?a\.?|pty|limited|company|corporation|incorporated|lp|llp)\.?\s*$/i;
const CITY_REGION_LINE = /^[^,]{2,60},\s*(?:(?:[A-Z]{2})\b|[A-Z][A-Za-z]*(?:\s[A-Z][A-Za-z]*)*)(?:\s+\d{5}(?:-\d{4})?)?(?:\s*[,-]\s*[A-Z][A-Za-z]*(?:\s[A-Z][A-Za-z]*)*)?$/;
const LOCATION_MODE_LINE = /^(?:remote|hybrid|on-?site|telecommute)\b/i;
const RATING_LINE = /^\d(?:\.\d)?\s*[★☆]?$/;
const JOB_KEY_PARAM = /[?&](?:jk|vjk|jobkey|job_key|job_id|jobid|reqid|req_id|gh_jid|requisition_id|posting_id|id)=([^&#]+)/i;

function normalizeSpace(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
}

function signatureKey(value) {
    return normalizeSpace(value).toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function cleanCardTitle(raw, card = {}) {
    let text = normalizeSpace(raw);
    if (!text || text.length > 160) return '';
    const regionZip = String(card.location || '').match(/\b([A-Z]{2})\s+(\d{5})\b/);
    if (regionZip) {
        const tail = new RegExp(`\\s*\\b${regionZip[1]}\\s+${regionZip[2]}\\b\\s*$`, 'i');
        text = text.replace(tail, '').trim();
    }
    const cleaned = cleanJobTitleCandidate(text, {
        company: card.company || '',
        locations: card.location ? [card.location] : [],
        text: Array.isArray(card.lines) ? card.lines.join('\n') : String(card.text || '')
    });
    if (cleaned) return cleaned;
    if (isChromeTitle(text) || text.length > 120) return '';
    return text;
}

export function cleanCardCompany(raw, context = {}) {
    let text = normalizeSpace(raw);
    if (!text || text.length > 120) return '';
    if (context.title && signatureKey(text) === signatureKey(context.title)) return '';
    text = text.replace(/\s*\d\.\d\s*[★☆]*\s*$/u, '');
    text = text.replace(/\s*\d+\s*[★☆]+\s*$/u, '');
    text = text.replace(/\s+\d[\d,]*\s*(?:reviews?|ratings?)\s*$/i, '');
    text = text.replace(/\s*\b(?:reviews?|ratings?)\s*$/i, '');
    text = normalizeSpace(text);
    if (!text) return '';
    if (CITY_REGION_LINE.test(text) && !LEGAL_TAIL.test(text)) return '';
    const sanitized = sanitizeCompanyName(text);
    return sanitized.valid ? sanitized.normalizedName : '';
}

export function cleanCardLocation(raw) {
    let text = normalizeSpace(raw);
    if (!text || text.length > 120) return '';
    const mode = text.match(/^(remote|hybrid|on-?site)\s+work\s+in\s+(.+)$/i);
    if (mode) {
        const label = /^(?:remote|hybrid)$/i.test(mode[1]) ? mode[1][0].toUpperCase() + mode[1].slice(1).toLowerCase() : 'On-site';
        text = `${mode[2].trim()} (${label})`;
    }
    text = text.replace(/\s*\([^)]*\bareas?\s*\)\s*$/i, '');
    text = text.replace(/(,\s*[A-Za-z]{2})\s+\d{5}(?:-\d{4})?\s*$/, '$1');
    text = text.replace(/(,\s*[A-Za-z]{2})\s+[A-Za-z]\d[A-Za-z]\s*\d[A-Za-z]\d\s*$/i, '$1');
    text = normalizeSpace(text);
    if (!text) return '';
    if (BADGE_LINE.test(text) || SALARY_LINE.test(text) || EMPLOYMENT_LINE.test(text) || DATE_LINE.test(text)) return '';
    const sanitized = sanitizeLocation(text);
    return sanitized.valid ? sanitized.normalizedName : '';
}

function isLocationLine(line) {
    if (!line || line.length > 120) return false;
    if (LOCATION_MODE_LINE.test(line)) return true;
    if (/^\d+\s*\+?\s*(?:locations|cities|countries)/i.test(line)) return false;
    if (LEGAL_TAIL.test(line)) return false;
    return CITY_REGION_LINE.test(line);
}

function isNoiseLine(line) {
    return BADGE_LINE.test(line)
        || SALARY_LINE.test(line)
        || EMPLOYMENT_LINE.test(line)
        || DATE_LINE.test(line)
        || SCHEDULE_LINE.test(line)
        || RATING_LINE.test(line);
}

// A board without company/location markup still prints the card in reading
// order: title, then badges, then the employer, then the place.
export function completeCardFromLines(card) {
    const lines = (Array.isArray(card && card.lines) ? card.lines : [])
        .map(normalizeSpace)
        .filter(Boolean)
        .slice(0, MAX_CARD_LINES);
    const rawTitle = normalizeSpace(card && card.rawTitle);
    const start = lines.findIndex((line) => signatureKey(line) === signatureKey(rawTitle));
    const rest = lines.slice(start >= 0 ? start + 1 : 0);
    let company = normalizeSpace(card && card.company);
    let location = normalizeSpace(card && card.location);
    rest.forEach((line) => {
        if (!line || line.length > 120 || isNoiseLine(line)) return;
        if (!location && isLocationLine(line)) {
            location = line;
            return;
        }
        if (!company) company = line;
    });
    return { company, location };
}

export function cardKey(card) {
    const href = String((card && card.href) || '');
    const param = href.match(JOB_KEY_PARAM);
    if (param) return decodeSafe(param[1]);
    const id = String((card && card.id) || '');
    if (id) return id;
    return `sig:${signatureKey(card && card.title)}|${signatureKey(card && card.company)}`;
}

function decodeSafe(value) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

export function cardUrl(card, pageUrl = '') {
    const href = String((card && card.href) || '');
    if (!href || /^(?:javascript|mailto|tel|#)/i.test(href)) return '';
    try {
        const url = new URL(href, pageUrl || undefined);
        return /^https?:$/.test(url.protocol) ? url.href : '';
    } catch {
        return '';
    }
}

export function viewportState(card) {
    const top = Number(card && card.top);
    const bottom = Number(card && card.bottom);
    const vh = Number(card && card.vh);
    if (!Number.isFinite(top) || !Number.isFinite(bottom) || !(vh > 0)) {
        return { visible: 0, distance: Infinity };
    }
    const height = Math.max(bottom - top, 1);
    const overlap = Math.max(0, Math.min(bottom, vh) - Math.max(top, 0));
    const distance = overlap > 0 ? 0 : (top >= vh ? top - vh : Math.abs(Math.min(bottom, 0)));
    return { visible: Math.min(1, overlap / Math.min(height, vh)), distance };
}

export function rankJobCards(cards) {
    const ranked = (Array.isArray(cards) ? cards : []).map((card, order) => ({
        ...card,
        order: Number.isFinite(card.order) ? card.order : order,
        ...viewportState(card)
    }));
    ranked.sort((a, b) => (
        b.visible - a.visible
        || a.distance - b.distance
        || a.order - b.order
    ));
    return ranked.map((card, rank) => {
        const { order, distance, ...rest } = card;
        return { ...rest, rank };
    });
}

export function isListingPage({ cardCount = 0, postingCount = 0, mainTitle = '' } = {}) {
    if (cardCount < MIN_LISTING_CARDS) return false;
    // A page that declares a JobPosting is a posting, whatever cards sit in
    // its "similar jobs" sidebar.
    if (Number(postingCount) >= 1) return false;
    if (cardCount >= 5) return true;
    return !String(mainTitle || '').trim();
}

// One flat list from every frame's answer. The top frame comes first so its
// geometry (the one the user actually sees) wins when two cards tie.
export function mergeFrameJobCards(frames = []) {
    let answered = false;
    const out = [];
    (Array.isArray(frames) ? frames : []).forEach((entry) => {
        const payload = entry && entry.frame && typeof entry.frame === 'object' ? entry.frame : entry;
        if (!payload || typeof payload !== 'object' || !Array.isArray(payload.jobCards)) return;
        answered = true;
        payload.jobCards.forEach((card) => {
            if (!card || typeof card !== 'object') return;
            if (out.length >= MAX_CARDS * 2) return;
            out.push({ ...card, vh: Number(payload.viewportHeight) || Number(card.vh) || 0, frameId: Number(entry.frameId) || 0 });
        });
    });
    if (!answered) return null;
    const top = out.filter((card) => card.frameId === 0);
    return [...top, ...out.filter((card) => card.frameId !== 0)];
}

export function buildJobCards(rawCards, context = {}) {
    const seen = new Set();
    const cards = [];
    (Array.isArray(rawCards) ? rawCards : []).forEach((raw, order) => {
        if (!raw || typeof raw !== 'object') return;
        const filled = completeCardFromLines(raw);
        const title = cleanCardTitle(raw.title, { ...raw, ...filled });
        if (!title) return;
        const company = cleanCardCompany(filled.company, { title });
        const location = cleanCardLocation(filled.location);
        const key = cardKey({ ...raw, title, company });
        if (seen.has(key)) return;
        seen.add(key);
        cards.push({
            key,
            url: cardUrl(raw, context.pageUrl),
            title,
            rawTitle: normalizeSpace(raw.title),
            company,
            location,
            top: Number(raw.top),
            bottom: Number(raw.bottom),
            vh: Number(raw.vh) || Number(context.viewportHeight) || 0,
            order
        });
    });
    const ranked = rankJobCards(cards);
    const isListing = isListingPage({
        cardCount: ranked.length,
        postingCount: context.postingCount,
        mainTitle: context.mainTitle
    });
    return { cards: ranked.slice(0, MAX_CARDS), isListing };
}

// A listing page (search results) shows many postings under one URL, so the
// most visible card stands in for "the posting".
export function applyListingCard(jd, cards) {
    const top = (Array.isArray(cards) ? cards : [])[0];
    if (!top) return jd;
    const companies = cards.filter((card) => card.company);
    return {
        ...jd,
        title: top.title,
        rawTitle: top.rawTitle || top.title,
        titleSource: 'card',
        titleConfidence: 1,
        titleCandidates: cards.slice(0, 6).map((card) => ({ value: card.title, source: 'card' })),
        company: top.company || '',
        companySource: top.company ? 'card' : '',
        companyCandidates: companies.slice(0, 6).map((card) => ({ value: card.company, source: 'card' })),
        location: top.location || '',
        locationCandidates: cards.map((card) => card.location).filter(Boolean),
        listingLocation: top.location || ''
    };
}

// Typeahead order for the review dialog: what the user typed first (exact,
// prefix, every word, substring), then the order the entries came in — which
// is the on-screen order the cards were ranked by.
export function rankSuggestions(entries, query = '') {
    const list = (Array.isArray(entries) ? entries : []).map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => entry && normalizeSpace(entry.value));
    const needle = normalizeSpace(query).toLowerCase();
    if (!needle) return list.map(({ entry }) => entry);
    const words = needle.split(' ').filter(Boolean);
    const scored = [];
    list.forEach(({ entry, index }) => {
        const value = normalizeSpace(entry.value).toLowerCase();
        const valueWords = value.split(/[^a-z0-9+.#]+/).filter(Boolean);
        let score = -1;
        if (value === needle) score = 5;
        else if (value.startsWith(needle)) score = 4;
        else if (words.every((word) => valueWords.some((part) => part.startsWith(word)))) score = 3;
        else if (value.includes(needle)) score = 2;
        else if (words.every((word) => value.includes(word))) score = 1;
        if (score < 0) return;
        scored.push({ entry, index, score });
    });
    return scored
        .sort((a, b) => b.score - a.score || a.index - b.index)
        .map(({ entry }) => entry);
}

const api = {
    MAX_CARDS,
    MIN_LISTING_CARDS,
    cleanCardTitle,
    cleanCardCompany,
    cleanCardLocation,
    completeCardFromLines,
    cardKey,
    cardUrl,
    viewportState,
    rankJobCards,
    isListingPage,
    mergeFrameJobCards,
    buildJobCards,
    applyListingCard,
    rankSuggestions
};

if (typeof window !== 'undefined') window.PocketResumeJobCards = api;

export default api;
