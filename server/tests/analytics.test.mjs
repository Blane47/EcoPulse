// Analytics: the numbers behind the dashboard charts, Reports page and map zone panel
import { req, check, done } from './helpers.mjs';

const admin = (await req('POST', '/auth/login', { body: { email: 'admin@ecopulse.cm', password: 'admin123' } })).data;
const collector = (await req('POST', '/auth/collector-login', { body: { email: 'emmanuel@ecopulse.cm', password: 'collector123' } })).data;

// --- Access
check('analytics needs a token', (await req('GET', '/activity/analytics')).status === 401);
check('collectors cannot read analytics', (await req('GET', '/activity/analytics', { token: collector.token })).status === 403);

const before = await req('GET', '/activity/analytics', { token: admin.token });
check('admin reads analytics', before.status === 200);
const a = before.data;

// --- Shape and internal consistency
check('seven days of trend data, oldest first', a.daily.length === 7 && a.daily[0].date < a.daily[6].date);
check('four zones', a.zones.length === 4 && a.zones.map((z) => z.zone).join() === 'Molyko,Great Soppo,Bonduma,Buea Town');
check('bin total matches the zones', a.totals.totalBins === a.zones.reduce((n, z) => n + z.totalBins, 0));
check('bin types add up to the bin total', a.binTypes.reduce((n, t) => n + t.count, 0) === a.totals.totalBins);
check('overdue = critical bins across zones', a.totals.overdueBins === a.zones.reduce((n, z) => n + z.critical, 0));
check('7-day collections match the daily series', a.totals.collections7d === a.daily.reduce((n, d) => n + d.actual, 0));
check('zone health is a percentage', a.zones.every((z) => z.health >= 0 && z.health <= 100));
check('zones at risk counts non-optimal zones', a.totals.zonesAtRisk === a.zones.filter((z) => z.status !== 'optimal').length);
check('seed gives a week of history', a.totals.collections7d > 0 && a.daily.some((d) => d.scheduled > 0));
check('only municipal collectors in the performance table', a.collectors.length > 0 && a.collectors.every((c) => c.name && typeof c.collectionsMonth === 'number'));

const dashboard = await req('GET', '/activity/dashboard', { token: admin.token });
check('dashboard and analytics agree on today', dashboard.data.collectionsToday === a.totals.collectionsToday);

// --- Marking a bin collected is counted
const { bins } = (await req('GET', '/bins?limit=100', { token: admin.token })).data;
const critical = bins.find((b) => b.status === 'critical' && b.assignedCollector);
const collect = await req('PATCH', `/bins/${critical._id}/collect`, { token: admin.token });
check('admin marks a critical bin collected', collect.status === 200 && collect.data.fillLevel === 0);

const after = (await req('GET', '/activity/analytics', { token: admin.token })).data;
const zoneBefore = a.zones.find((z) => z.zone === critical.zone);
const zoneAfter = after.zones.find((z) => z.zone === critical.zone);
check('collection counted in totals', after.totals.totalCollections === a.totals.totalCollections + 1);
check('collection counted today', after.totals.collectionsToday === a.totals.collectionsToday + 1 && after.daily[6].actual === a.daily[6].actual + 1);
check('zone loses a critical bin', zoneAfter.critical === zoneBefore.critical - 1 && after.totals.overdueBins === a.totals.overdueBins - 1);

const latest = (await req('GET', '/activity?limit=1', { token: admin.token })).data[0];
check('activity credited to the assigned collector', latest.bin?._id === critical._id && String(latest.collector?._id) === String(critical.assignedCollector?._id || critical.assignedCollector));

done();
