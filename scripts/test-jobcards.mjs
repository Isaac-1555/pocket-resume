// scripts/test-jobcards.mjs
// Job cards: the values read off a listing page, the on-screen ranking and the
// typeahead order. Pure functions only, no browser.

import assert from 'node:assert/strict';
import {
    cleanCardTitle,
    cleanCardCompany,
    cleanCardLocation,
    completeCardFromLines,
    cardKey,
    cardUrl,
    rankJobCards,
    isListingPage,
    mergeFrameJobCards,
    buildJobCards,
    applyListingCard,
    rankSuggestions
} from '../job-cards.js';

// --- cleaning -------------------------------------------------------------

assert.equal(cleanCardTitle('Data Analyst', { lines: ['Data Analyst'] }), 'Data Analyst');
assert.equal(cleanCardTitle('Careers at Acme', { lines: ['Careers at Acme'] }), '', 'page chrome is not a title');
assert.equal(cleanCardTitle('LinkedIn', { lines: ['LinkedIn'] }), '', 'a job board name is not a title');
assert.equal(
    cleanCardTitle('Data Analyst Sr MI 48075', { location: 'Southfield, MI 48075', lines: ['Data Analyst Sr MI 48075'] }),
    'Data Analyst Sr',
    'a trailing region + zip that the card repeats as its location is dropped'
);
assert.equal(
    cleanCardTitle('Software Engineer (Integrations)', { location: 'Toronto, ON', lines: ['Software Engineer (Integrations)'] }),
    'Software Engineer (Integrations)',
    'a parenthetical that is not a location stays'
);

assert.equal(cleanCardCompany('Google 3.8', { title: 'Software Engineer' }), 'Google', 'the rating is dropped');
assert.equal(cleanCardCompany('Amazon 12,345 reviews', { title: 'Software Engineer' }), 'Amazon');
assert.equal(cleanCardCompany('Plano, TX', { title: 'Software Engineer' }), '', 'a location is not a company');
assert.equal(cleanCardCompany('Software Engineer', { title: 'Software Engineer' }), '', 'the title is not the company');
assert.equal(cleanCardCompany('Joint Active Systems, Inc.', { title: 'Data Analyst' }), 'Joint Active Systems, Inc.');
assert.equal(cleanCardCompany('3M', { title: 'Data Analyst' }), '3M');

assert.equal(cleanCardLocation('Chicago, IL 60654 (River North area)'), 'Chicago, IL', 'the area note and the zip are dropped');
assert.equal(cleanCardLocation('Hybrid work in Waipahu, HI 96797'), 'Waipahu, HI 96797 (Hybrid)');
assert.equal(cleanCardLocation('Remote'), 'Remote');
assert.equal(cleanCardLocation('Toronto, ON M5V 1A1'), 'Toronto, ON');
assert.equal(cleanCardLocation('Easily apply'), '', 'a badge is not a location');
assert.equal(cleanCardLocation('$80,184 - $120,277 a year'), '', 'a salary is not a location');

// --- lines fallback -------------------------------------------------------

assert.deepEqual(
    completeCardFromLines({ rawTitle: 'Data Analyst', lines: ['Data Analyst', 'Easily apply', 'Acme Corp', 'Full-time', 'Remote', '$20 - $30 an hour'] }),
    { company: 'Acme Corp', location: 'Remote' },
    'a board without company/location markup is read in reading order'
);
assert.deepEqual(
    completeCardFromLines({ rawTitle: 'Barista', lines: ['Barista', '4.1', 'Cafe Ltd.', 'Boston, MA 02110'] }),
    { company: 'Cafe Ltd.', location: 'Boston, MA 02110' },
    'a rating line is skipped'
);
assert.deepEqual(
    completeCardFromLines({ rawTitle: 'Nurse', company: 'Hospital', location: 'Austin, TX', lines: ['Nurse', 'Hospital', 'Austin, TX'] }),
    { company: 'Hospital', location: 'Austin, TX' },
    'markup beats the lines'
);

// --- ranking --------------------------------------------------------------

const ranked = rankJobCards([
    { title: 'Off screen below', top: 900, bottom: 1100, vh: 700 },
    { title: 'On screen', top: 100, bottom: 300, vh: 700 },
    { title: 'Half visible', top: -100, bottom: 100, vh: 700 }
]);
assert.deepEqual(ranked.map((card) => card.title), ['On screen', 'Half visible', 'Off screen below']);
assert.equal(ranked[0].visible, 1);
assert.ok(ranked[1].visible > 0 && ranked[1].visible < 1);
assert.equal(ranked[2].visible, 0);

assert.equal(isListingPage({ cardCount: 3 }), true);
assert.equal(isListingPage({ cardCount: 1 }), false, 'one card is not a listing');
assert.equal(
    isListingPage({ cardCount: 4, postingCount: 1 }),
    false,
    'a page that declares a JobPosting wins over its sidebar cards'
);
assert.equal(
    isListingPage({ cardCount: 8, postingCount: 1 }),
    false,
    'even a long sidebar never turns a posting into a listing'
);
assert.equal(isListingPage({ cardCount: 3, mainTitle: 'Senior Engineer' }), false, 'a small set of cards with a real page title is left alone');
assert.equal(isListingPage({ cardCount: 6, mainTitle: 'Senior Engineer' }), true, 'a long list of cards is a listing');

// --- frames ---------------------------------------------------------------

const merged = mergeFrameJobCards([
    { frameId: 3, frame: { jobCards: [{ title: 'From an ad frame', top: 10, bottom: 50 }], viewportHeight: 700 } },
    { frameId: 0, frame: { jobCards: [{ title: 'Top frame job', top: 100, bottom: 200 }], viewportHeight: 700 } }
]);
assert.deepEqual(merged.map((card) => card.title), ['Top frame job', 'From an ad frame'], 'the top frame comes first');
assert.equal(merged[0].vh, 700);
assert.equal(mergeFrameJobCards([{ frameId: 0, frame: {} }]), null, 'a frame that answered nothing is not an empty listing');

// --- cards ----------------------------------------------------------------

const deck = buildJobCards([
    { title: 'Staff Software Engineer', company: 'Google 3.8', location: 'Mountain View, CA 94043', top: 200, bottom: 400, vh: 700, href: '/rc/clk?jk=abc&bb=1' },
    { title: 'Barista', company: 'Cafe Ltd.', location: 'Remote', top: -900, bottom: -700, vh: 700 },
    { title: 'Careers at Acme', company: 'Acme', location: '', top: 0, bottom: 100, vh: 700 }
], { pageUrl: 'https://www.indeed.com/jobs?q=x' });
assert.equal(deck.isListing, true);
assert.deepEqual(deck.cards.map((card) => card.title), ['Staff Software Engineer', 'Barista'], 'chrome is dropped');
assert.equal(deck.cards[0].company, 'Google');
assert.equal(deck.cards[0].key, 'abc', 'the posting key comes from the link');
assert.equal(deck.cards[0].url, 'https://www.indeed.com/rc/clk?jk=abc&bb=1');
assert.equal(cardUrl({ href: 'javascript:void(0)' }, 'https://x.test'), '');
assert.equal(cardKey({ title: 'Same', company: 'Same Co' }), 'sig:same|same co');

const jd = applyListingCard(
    { title: '', company: '', location: '', titleMeta: {}, companyMeta: {}, locationMeta: {} },
    deck.cards
);
assert.equal(jd.title, 'Staff Software Engineer', 'the most visible card is the default');
assert.equal(jd.company, 'Google');
assert.equal(jd.location, 'Mountain View, CA');
assert.deepEqual(jd.companyCandidates.map((c) => c.value), ['Google', 'Cafe Ltd.']);
assert.equal(jd.titleSource, 'card');

// --- typeahead ------------------------------------------------------------

const entries = [
    { value: 'Software Engineer' },
    { value: 'Senior Software Engineer' },
    { value: 'Staff Software Engineer' },
    { value: 'Nurse' }
];
assert.deepEqual(rankSuggestions(entries, '').map((e) => e.value), entries.map((e) => e.value), 'no query keeps the on-screen order');
assert.deepEqual(rankSuggestions(entries, 'software engineer').map((e) => e.value), ['Software Engineer', 'Senior Software Engineer', 'Staff Software Engineer']);
assert.deepEqual(rankSuggestions(entries, 'staff').map((e) => e.value), ['Staff Software Engineer']);
assert.deepEqual(rankSuggestions(entries, 'eng sen').map((e) => e.value), ['Senior Software Engineer'], 'every word must match');
assert.deepEqual(rankSuggestions(entries, 'zzz'), []);

const dupes = [{ value: 'Acme' }, { value: 'Acme' }, { value: 'Beta' }];
assert.equal(rankSuggestions(dupes, 'acme').length, 2, 'rankSuggestions keeps what it is given; dedupe happens before it');

console.log('job card tests passed');
