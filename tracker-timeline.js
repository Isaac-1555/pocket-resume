export const TIMELINE_DAYS = 30;

function pad2(value) {
    return String(value).padStart(2, '0');
}

function toDate(value) {
    if (value === null || value === undefined || value === '') return null;
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
}

export function dayKey(value) {
    const date = toDate(value);
    if (!date) return '';
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function startOfLocalDay(value) {
    const date = toDate(value);
    if (!date) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function applicationTs(app) {
    if (!app) return null;
    const applied = toDate(app.appliedDate);
    if (applied) return applied.getTime();
    const saved = toDate(app.dateSaved);
    return saved ? saved.getTime() : null;
}

export function buildDailyCounts(apps, days = TIMELINE_DAYS, now = Date.now()) {
    const requested = Math.floor(Number(days));
    const size = Number.isFinite(requested) ? Math.max(1, requested) : TIMELINE_DAYS;
    const today = toDate(now) || new Date();
    const buckets = [];
    for (let i = size - 1; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
        buckets.push({ key: dayKey(date), ts: date.getTime(), date, count: 0, apps: [] });
    }

    const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));
    const skipped = [];
    (Array.isArray(apps) ? apps : []).forEach((app) => {
        const key = dayKey(applicationTs(app));
        const bucket = key ? byKey.get(key) : null;
        if (!bucket) {
            skipped.push(app);
            return;
        }
        bucket.count += 1;
        bucket.apps.push(app);
    });

    return {
        days: buckets,
        total: buckets.reduce((sum, bucket) => sum + bucket.count, 0),
        skipped,
    };
}

const api = {
    TIMELINE_DAYS,
    dayKey,
    startOfLocalDay,
    applicationTs,
    buildDailyCounts,
};

if (typeof window !== 'undefined') window.PocketResumeTimeline = api;

export default api;
