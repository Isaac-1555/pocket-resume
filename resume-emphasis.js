// resume-emphasis.js
// Shared inline bold support for the PDF renderers. The aligner returns the
// JD skill terms that landed in the bullets (`resume.emphasis`); this module
// lays those words out in bold inside the sentence without changing the text.
(function () {
    'use strict';

    const COMPILED_CACHE = new WeakMap();
    const METRIC_PATTERN = /(?<![A-Za-z0-9])(?:p)?(?:\$\s*)?\d[\d,.]*(?:\s*[-–—]\s*\d[\d,.]*)?(?:\s*(?:%|percent(?:age)?|x|k|m|b|bn|mm|million|billion|ms|sec(?:onds?)?|min(?:s|utes?)?|hrs?|hours?|days?|weeks?|months?|years?))?(?![A-Za-z0-9])/gi;

    function escapeRegExp(text) {
        return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    function termKey(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/[^a-z0-9+#./ -]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function cleanTerms(terms) {
        if (!Array.isArray(terms)) return [];
        const seen = new Set();
        const out = [];
        for (const raw of terms) {
            if (typeof raw !== 'string') continue;
            const term = raw.replace(/\s+/g, ' ').trim();
            const key = termKey(term);
            if (!term || key.length < 2 || seen.has(key)) continue;
            seen.add(key);
            out.push({ term, key });
        }
        out.sort((a, b) => (b.key.length - a.key.length) || a.key.localeCompare(b.key));
        return out;
    }

    function compileTerms(terms) {
        if (!Array.isArray(terms)) return null;
        if (COMPILED_CACHE.has(terms)) return COMPILED_CACHE.get(terms);
        const list = cleanTerms(terms);
        let compiled = null;
        if (list.length) {
            const pattern = new RegExp(
                `(?<![A-Za-z0-9])(?:${list.map((entry) => escapeRegExp(entry.term)).join('|')})(?![A-Za-z0-9])`,
                'gi'
            );
            compiled = { list, pattern };
        }
        COMPILED_CACHE.set(terms, compiled);
        return compiled;
    }

    function metricSpans(source) {
        const spans = [];
        METRIC_PATTERN.lastIndex = 0;
        let match;
        while ((match = METRIC_PATTERN.exec(source))) {
            if (!match[0]) {
                METRIC_PATTERN.lastIndex += 1;
                continue;
            }
            spans.push({ start: match.index, end: match.index + match[0].length });
        }
        return spans;
    }

    function findSpans(text, terms, options = {}) {
        const compiled = compileTerms(terms);
        const source = String(text || '');
        if (!source) return [];
        const spans = [];
        if (compiled) {
            compiled.pattern.lastIndex = 0;
            let match;
            while ((match = compiled.pattern.exec(source))) {
                if (!match[0]) {
                    compiled.pattern.lastIndex += 1;
                    continue;
                }
                spans.push({ start: match.index, end: match.index + match[0].length });
            }
        }
        if (options.metrics) spans.push(...metricSpans(source));
        spans.sort((a, b) => (a.start - b.start) || (b.end - a.end));
        const merged = [];
        for (const span of spans) {
            const last = merged[merged.length - 1];
            if (last && span.start < last.end) {
                last.end = Math.max(last.end, span.end);
            } else {
                merged.push({ ...span });
            }
        }
        return merged;
    }

    function mergeRuns(units) {
        const runs = [];
        for (const unit of units) {
            const last = runs[runs.length - 1];
            if (last && last.bold === unit.bold) last.text += unit.text;
            else runs.push({ text: unit.text, bold: unit.bold });
        }
        return runs;
    }

    function layout(doc, text, options = {}) {
        const clean = String(text == null ? '' : text).trim();
        if (!clean) return [];
        const fontSize = options.fontSize;
        const maxWidth = options.maxWidth;
        const fontFamily = options.fontFamily || 'helvetica';
        const fontStyle = options.fontStyle || 'normal';
        const terms = options.terms;

        const spans = findSpans(clean, terms, { metrics: !!options.metrics });
        if (!spans.length) {
            doc.setFont(fontFamily, fontStyle);
            doc.setFontSize(fontSize);
            return doc.splitTextToSize(clean, maxWidth).map((line) => [{ text: line, bold: false }]);
        }

        const units = [];
        const wordRe = /\S+\s*/g;
        let match;
        while ((match = wordRe.exec(clean))) {
            const unitText = match[0];
            const start = match.index;
            const core = unitText.replace(/\s+$/, '');
            const coreEnd = start + core.length;
            const bold = spans.some((span) => span.start < coreEnd && span.end > start);
            units.push({ text: unitText, core, bold });
        }

        const measure = (value, bold) => {
            doc.setFont(fontFamily, bold ? 'bold' : fontStyle);
            doc.setFontSize(fontSize);
            return doc.getTextWidth(value);
        };

        const lines = [];
        let line = [];
        let width = 0;
        for (const unit of units) {
            const coreWidth = measure(unit.core, unit.bold);
            const fullWidth = unit.text.length === unit.core.length ? coreWidth : measure(unit.text, unit.bold);
            if (line.length && width + coreWidth > maxWidth + 0.01) {
                lines.push(mergeRuns(line));
                line = [];
                width = 0;
            }
            line.push({ text: unit.text, bold: unit.bold });
            width += fullWidth;
        }
        if (line.length) lines.push(mergeRuns(line));
        return lines;
    }

    function drawLines(doc, lines, x, y, options = {}) {
        const fontSize = options.fontSize;
        const lineHeight = options.lineHeight || 1.2;
        const fontFamily = options.fontFamily || 'helvetica';
        const fontStyle = options.fontStyle || 'normal';
        const color = options.color || '#000000';
        const step = fontSize * lineHeight;
        let cy = y;
        for (const runs of lines || []) {
            let cx = x;
            for (const run of runs) {
                doc.setFont(fontFamily, run.bold ? 'bold' : fontStyle);
                doc.setFontSize(fontSize);
                doc.setTextColor(color);
                doc.text(run.text, cx, cy);
                cx += doc.getTextWidth(run.text);
            }
            cy += step;
        }
        return cy;
    }

    const api = { findSpans, layout, drawLines };
    if (typeof window !== 'undefined') window.PocketResumeEmphasis = api;
})();
