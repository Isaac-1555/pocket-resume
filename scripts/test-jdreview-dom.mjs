// scripts/test-jdreview-dom.mjs
// The job-details dialog in a real browser: the listing note, the chips, the
// typeahead (Tab fills, Escape closes the list only) and field independence -
// picking a location must never rewrite the company. sidebar.html is served
// over HTTP with a stubbed chrome API. It needs a browser: when Chromium is
// not installed the test says so and passes.
//
// Usage: npm run test:jdreview-dom

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

let chromium = null;
try {
    ({ chromium } = await import('playwright'));
} catch (error) {
    console.log('job-details dialog tests skipped (playwright is not installed)');
    process.exit(0);
}

let browser = null;
try {
    browser = await chromium.launch();
} catch (error) {
    console.log('job-details dialog tests skipped (no Chromium available)');
    process.exit(0);
}

const CONTENT_TYPES = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.json': 'application/json',
    '.png': 'image/png'
};

const server = http.createServer((request, response) => {
    const url = decodeURIComponent(String(request.url || '/').split('?')[0]);
    const file = path.join(root, url === '/' ? 'sidebar.html' : url);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        response.writeHead(404);
        response.end('not found');
        return;
    }
    response.writeHead(200, { 'content-type': CONTENT_TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const page = await browser.newPage({ viewport: { width: 420, height: 900 } });
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(error.message));

await page.addInitScript(() => {
    const store = {};
    const area = {
        get(keys, cb) {
            const out = {};
            const list = keys == null
                ? Object.keys(store)
                : (typeof keys === 'string' ? [keys] : (Array.isArray(keys) ? keys : Object.keys(keys)));
            list.forEach((key) => { if (key in store) out[key] = store[key]; });
            const promise = Promise.resolve(out);
            if (cb) { promise.then(cb); return; }
            return promise;
        },
        set(items, cb) {
            Object.assign(store, items);
            const promise = Promise.resolve();
            if (cb) { promise.then(cb); return; }
            return promise;
        },
        remove(keys, cb) {
            [].concat(keys || []).forEach((key) => { delete store[key]; });
            const promise = Promise.resolve();
            if (cb) { promise.then(cb); return; }
            return promise;
        }
    };
    const event = () => ({ addListener() {}, removeListener() {} });
    window.chrome = {
        storage: { local: area, session: area, onChanged: event() },
        runtime: {
            id: 'test',
            lastError: null,
            sendMessage(message, cb) { if (cb) setTimeout(() => cb({ status: 'success' }), 0); },
            getURL: (value) => value,
            onMessage: event(),
            onMessageExternal: event(),
            onConnect: event(),
            onInstalled: event(),
            onStartup: event()
        },
        tabs: {
            query: async () => [{ id: 1, url: 'https://www.indeed.com/jobs?q=x', title: 'Indeed' }],
            get: async () => ({ id: 1, url: 'https://www.indeed.com/jobs?q=x', title: 'Indeed' }),
            sendMessage(tabId, message, cb) { if (cb) cb(); },
            onActivated: event(),
            onCreated: event(),
            onRemoved: event(),
            onUpdated: event()
        },
        downloads: { download() {}, onChanged: event() },
        alarms: { create() {}, clear() {}, onAlarm: event() },
        sidePanel: { setPanelBehavior: async () => {} },
        action: {},
        commands: { onCommand: event() },
        contextMenus: { onClicked: event() }
    };
    window.CloudSync = {
        init: async () => {},
        getAccessState: async () => ({ signedIn: false, isSupporter: false, resolved: true, healthy: true }),
        startAutoSync() {},
        isSignedIn: async () => false
    };
});
await page.route('**/cloud-sync-core.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));

const cards = [
    { key: 'a', url: 'https://www.indeed.com/viewjob?jk=a', title: 'Data Analyst', company: 'Acme Corp', location: 'Toronto, ON', visible: 1 },
    { key: 'b', url: 'https://www.indeed.com/viewjob?jk=b', title: 'Backend Engineer', company: 'Beta Inc', location: 'Remote', visible: 0.8 },
    { key: 'c', url: 'https://www.indeed.com/viewjob?jk=c', title: 'Product Designer', company: 'Gamma Studio', location: 'Vancouver, BC', visible: 0.2 }
];
const jobMeta = {
    title: 'Data Analyst',
    company: 'Acme Corp',
    location: 'Toronto, ON',
    recruiterName: '',
    listing: true,
    jobCards: cards,
    titleMeta: { originalValue: 'Data Analyst', candidates: cards.map((card) => ({ value: card.title })) },
    companyMeta: { originalValue: 'Acme Corp', candidates: cards.map((card) => ({ value: card.company })) },
    locationMeta: { originalValue: 'Toronto, ON', candidates: cards.map((card) => ({ value: card.location })) }
};

try {
    await page.goto(`http://127.0.0.1:${port}/sidebar.html`);
    await page.waitForFunction(() => (
        window.PocketResumeJdReview
        && window.PocketResumeJobCards
        && window.PocketResumeCompanyDirectory
        && window.PocketResumeTitleDirectory
        && window.PocketResumeLocationDirectory
    ), null, { timeout: 15000 });

    const field = (id) => page.evaluate((key) => document.getElementById(key).value, id);

    await page.evaluate((meta) => { window.__review = window.PocketResumeJdReview.show(meta, null); }, jobMeta);
    await page.waitForSelector('#jdReviewModal', { state: 'visible' });

    assert.equal(await field('jdTitleInput'), 'Data Analyst', 'the most visible card fills the dialog');
    assert.equal(await field('jdCompanyInput'), 'Acme Corp');
    assert.equal(await field('jdLocationInput'), 'Toronto, ON');
    assert.match(await page.textContent('#jdListingNote'), /3 jobs on this page/, 'a listing is announced');
    assert.equal(
        await page.$$eval('#jdTitleCandidates .jd-location-candidate', (nodes) => nodes.length),
        3,
        'every card title is a chip'
    );

    // Tab completes the best title match and touches nothing else.
    await page.click('#jdTitleInput');
    await page.fill('#jdTitleInput', 'back');
    await page.waitForSelector('#jdTitleTypeahead .jd-typeahead-option');
    await page.keyboard.press('Tab');
    assert.equal(await field('jdTitleInput'), 'Backend Engineer');
    assert.equal(await field('jdCompanyInput'), 'Acme Corp', 'picking a title leaves the company alone');
    assert.equal(await field('jdLocationInput'), 'Toronto, ON', 'picking a title leaves the location alone');

    // The reported bug: changing the location rewrote the company.
    await page.click('#jdLocationInput');
    await page.fill('#jdLocationInput', 'van');
    await page.waitForSelector('#jdLocationTypeahead .jd-typeahead-option');
    await page.keyboard.press('Tab');
    assert.equal(await field('jdLocationInput'), 'Vancouver, BC');
    assert.equal(await field('jdCompanyInput'), 'Acme Corp', 'picking a location never rewrites the company');
    assert.equal(await field('jdTitleInput'), 'Backend Engineer', 'picking a location never rewrites the title');

    // Escape closes the list first, then cancels the dialog.
    await page.click('#jdCompanyInput');
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.getElementById('jdCompanyTypeahead').hidden), false, 'ArrowDown opens the list');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.getElementById('jdCompanyTypeahead').hidden), true);
    assert.equal(await page.evaluate(() => document.getElementById('jdReviewModal').style.display), 'flex', 'the first Escape only closes the list');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => window.__review), null, 'the second Escape cancels the run');

    // Apply returns the values and the picked card's own link.
    await page.evaluate((meta) => { window.__review = window.PocketResumeJdReview.show(meta, null); }, jobMeta);
    await page.waitForSelector('#jdReviewModal', { state: 'visible' });
    await page.click('#jdLocationInput');
    await page.fill('#jdLocationInput', 'van');
    await page.waitForSelector('#jdLocationTypeahead .jd-typeahead-option');
    await page.keyboard.press('Tab');
    await page.click('#jdReviewApplyBtn');
    const result = await page.evaluate(() => window.__review);
    assert.equal(result.values.location, 'Vancouver, BC');
    assert.equal(result.values.company, 'Acme Corp');
    assert.equal(result.cardUrl, 'https://www.indeed.com/viewjob?jk=c', 'the tracker entry gets the picked card link');
    assert.equal(result.listing, true);

    assert.deepEqual(pageErrors, [], 'the dialog runs without page errors');
} finally {
    await browser.close();
    server.close();
}

console.log('job-details dialog tests passed');
