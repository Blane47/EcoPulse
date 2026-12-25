import { useState, useEffect } from 'react';
import { Download, FileText, BarChart3, TrendingUp, AlertTriangle, Truck } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';
import { getCollectors } from '../api/collectors';
import { getBins } from '../api/bins';
import { getAnalytics } from '../api/activity';
import { toCsv, downloadCsv } from '../utils/csv';

// Waste-category colours (semantic, so not the brand blue)
const TYPE_COLORS = { Recyclable: '#22c55e', Organic: '#f59e0b', General: '#6b7280' };

// GET /bins is paginated; walk every page so the export has all bins
const fetchAllBins = async () => {
  const all = [];
  for (let page = 1; ; page++) {
    const { bins = [], totalPages = 1 } = await getBins({ page, limit: 100 });
    all.push(...bins);
    if (page >= totalPages || bins.length === 0) return all;
  }
};

export default function Reports() {
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    getAnalytics()
      .then(setData)
      .catch((err) => setLoadError(err.response?.data?.message || 'Could not load analytics. Check your connection and refresh.'));
  }, []);

  const totals = data?.totals;
  const dash = (v, fmt = (x) => x) => (v === undefined ? '—' : fmt(v));
  const binTotal = (data?.binTypes || []).reduce((n, t) => n + t.count, 0);
  const binTypes = (data?.binTypes || []).map((t) => ({
    name: t.type,
    value: binTotal ? Math.round((100 * t.count) / binTotal) : 0,
    count: t.count,
    color: TYPE_COLORS[t.type] || '#9ca3af',
  }));
  const zones = data?.zones || [];
  const maxOverdue = Math.max(1, ...zones.map((z) => z.critical));
  const range = data?.daily?.length
    ? `${new Date(`${data.daily[0].date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${new Date(`${data.daily.at(-1).date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`
    : 'Last 7 days';

  // The CSV carries the raw collector and bin records behind the charts
  const handleDownloadCsv = async () => {
    setExporting(true);
    setExportError('');
    try {
      const [collectorList, binList] = await Promise.all([getCollectors(), fetchAllBins()]);
      const rows = [
        ['Collectors'],
        ['Name', 'Phone', 'Zone', 'Status', 'Truck', 'Bins Assigned', 'Collections Today', 'Collections This Month', 'Efficiency (%)'],
        ...collectorList.map((c) => [
          c.name, c.phone, c.zone, c.status, c.truck,
          c.binsAssigned, c.collectionsToday, c.collectionsMonth, c.efficiency,
        ]),
        [],
        ['Bins'],
        ['Bin ID', 'Location', 'Zone', 'Type', 'Fill Level (%)', 'Status', 'Last Collected'],
        ...binList.map((b) => [
          b.binId, b.location, b.zone, b.type, b.fillLevel, b.status,
          b.lastCollected ? new Date(b.lastCollected).toISOString() : '',
        ]),
      ];
      const date = new Date().toISOString().slice(0, 10);
      downloadCsv(`ecopulse-report-${date}.csv`, toCsv(rows));
    } catch (err) {
      console.error('CSV export error:', err);
      setExportError(err.response?.data?.message || 'Could not prepare the CSV. Check your connection and try again.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-sm text-gray-500">Track collection performance and zone efficiency across the city</p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end print:hidden">
          <div className="flex gap-2">
            <button
              onClick={handleDownloadCsv}
              disabled={exporting}
              className="flex items-center gap-2 px-4 py-2.5 border border-card-border rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-60 disabled:cursor-wait"
            >
              <Download size={16} />
              {exporting ? 'Preparing…' : 'Download CSV'}
            </button>
            {/* "Save as PDF" from the print dialog; print:hidden drops the sidebar, navbar and these buttons */}
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
              style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)' }}
            >
              <FileText size={16} />
              Export PDF
            </button>
          </div>
          {exportError && <p className="text-xs text-red-600 sm:text-right" role="alert">{exportError}</p>}
        </div>
      </div>

      {loadError && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{loadError}</p>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <StatCard
          icon={<BarChart3 size={20} />}
          label="Total Collections"
          value={dash(totals?.totalCollections, (v) => v.toLocaleString())}
          color="green"
        />
        <StatCard
          icon={<TrendingUp size={20} />}
          label="Avg Fill"
          value={dash(totals?.avgFill, (v) => `${v}%`)}
          color="blue"
        />
        <StatCard
          icon={<AlertTriangle size={20} />}
          label="Zones at Risk"
          value={dash(totals?.zonesAtRisk, (v) => `${v} of ${zones.length}`)}
          color="yellow"
        />
        <StatCard
          icon={<Truck size={20} />}
          label="Collections (7 days)"
          value={dash(totals?.collections7d)}
          color="green"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        {/* Daily Collection Trends */}
        <div className="lg:col-span-2 bg-white rounded-card border border-card-border p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-1">Daily Collection Trends</h2>
          <p className="text-xs text-gray-400 mb-4">Bins collected vs bins due on the schedule · {range}</p>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data?.daily || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="#2563eb"
                strokeWidth={2}
                dot={{ fill: '#2563eb', r: 4 }}
                name="Actual"
              />
              <Line
                type="monotone"
                dataKey="scheduled"
                stroke="#93c5fd"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="Scheduled"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Bin Type Distribution */}
        <div className="bg-white rounded-card border border-card-border p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-1">Bin Type Distribution</h2>
          <p className="text-xs text-gray-400 mb-4">{binTotal} bins by waste category</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={binTypes}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {binTypes.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name, item) => [`${item.payload.count} bins (${value}%)`, name]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            {binTypes.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-gray-500">{item.name} {item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Overdue Bins by Zone */}
        <div className="bg-white rounded-card border border-card-border p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-1">Overdue Bins by Zone</h2>
          <p className="text-xs text-gray-400 mb-4">Bins 80% full or more, waiting for collection</p>
          <div className="space-y-3">
            {zones.map((zone) => (
              <div key={zone.zone} className="flex items-center gap-3">
                <span className="text-sm text-gray-700 w-28">{zone.zone}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-5 overflow-hidden">
                  {zone.critical > 0 && (
                    <div className="bg-critical h-5 rounded-full" style={{ width: `${(zone.critical / maxOverdue) * 100}%` }} />
                  )}
                </div>
                <span className="text-xs font-medium text-gray-600 w-12 text-right">{zone.critical} {zone.critical === 1 ? 'bin' : 'bins'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Collector Performance */}
        <div className="bg-white rounded-card border border-card-border p-5">
          <h2 className="text-sm font-semibold text-gray-900 mb-1">Collector Performance</h2>
          <p className="text-xs text-gray-400 mb-4">Municipal collectors · bins assigned and collections this month</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-card-border">
                <th className="text-left py-2 text-xs font-medium text-gray-400 uppercase">Collector</th>
                <th className="text-left py-2 text-xs font-medium text-gray-400 uppercase">Bins</th>
                <th className="text-left py-2 text-xs font-medium text-gray-400 uppercase">Month</th>
                <th className="text-left py-2 text-xs font-medium text-gray-400 uppercase">Eff.</th>
              </tr>
            </thead>
            <tbody>
              {(data?.collectors || []).map((c) => (
                <tr key={c._id} className="border-b border-card-border last:border-0">
                  <td className="py-2.5 text-gray-700">{c.name.split(' ')[0]} {c.name.split(' ')[1]?.[0]}.</td>
                  <td className="py-2.5 text-gray-600">{c.binsAssigned}</td>
                  <td className="py-2.5 text-gray-600">{c.collectionsMonth}</td>
                  <td className="py-2.5">
                    <Badge variant={c.efficiency >= 90 ? 'success' : c.efficiency >= 80 ? 'warning' : 'danger'}>
                      {c.efficiency}%
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
