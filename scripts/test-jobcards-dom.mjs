// scripts/test-jobcards-dom.mjs
// Job cards in a real DOM: the card collector in content.js runs against a
// saved Indeed search page and a generic openings list. It needs a browser:
// when Chromium is not installed the test says so and passes.
//
// Usage: npm run test:jobcards-dom

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'content.js'), 'utf8');
const indeed = fs.readFileSync(path.join(root, 'scripts/fixtures/indeed-search-cards.html'), 'utf8');

let chromium = null;
try {
    ({ chromium } = await import('playwright'));
} catch (error) {
    console.log('job card DOM tests skipped (playwright is not installed)');
    process.exit(0);
}

let browser = null;
try {
    browser = await chromium.launch();
} catch (error) {
    console.log('job card DOM tests skipped (no Chromium available)');
    process.exit(0);
}

async function collect(bodyHtml) {
    const page = await browser.newPage({ viewport: { width: 1000, height: 600 } });
    await page.setContent(`<html><body style="margin:0">${bodyHtml}</body></html>`);
    await page.addScriptTag({ content: 'window.chrome = { runtime: { onMessage: { addListener() {} }, sendMessage() {} } };' });
    await page.addScriptTag({ content: source });
    const result = await page.evaluate(() => collectJobCards());
    await page.close();
    return result;
}

try {
    const indeedResult = await collect(indeed);
    assert.equal(indeedResult.viewportHeight, 600);
    assert.equal(indeedResult.jobCards.length, 6, 'every Indeed card in the fixture is collected');
    const first = indeedResult.jobCards[0];
    assert.equal(first.title, 'Data Analyst');
    assert.equal(first.company, 'Affiliated Construction LLC');
    assert.equal(first.location, 'Hybrid work in Waipahu, HI 96797');
    assert.match(first.href, /jk=/, 'the card keeps its posting link');
    assert.equal(first.top, 0, 'the card carries its viewport position');
    assert.ok(first.bottom > first.top);
    assert.ok(
        indeedResult.jobCards.every((card, index) => index === 0 || card.top >= indeedResult.jobCards[index - 1].top),
        'cards come back in page order'
    );

    const generic = await collect(`
        <main>
            <section class="opening">
                <h2 class="job-title"><a href="/jobs/one">Backend Engineer</a></h2>
                <p>Acme Corp</p>
                <p>Remote</p>
                <p>$120k a year</p>
            </section>
            <section class="opening">
                <h2 class="job-title"><a href="/jobs/two">Product Designer</a></h2>
                <p>Beta Studio</p>
                <p>Toronto, ON</p>
            </section>
        </main>
    `);
    assert.equal(generic.jobCards.length, 2, 'a generic openings list is read too');
    assert.deepEqual(
        generic.jobCards.map((card) => card.title),
        ['Backend Engineer', 'Product Designer']
    );
} finally {
    await browser.close();
}

console.log('job card DOM tests passed');
