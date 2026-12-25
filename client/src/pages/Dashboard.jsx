import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2, TrendingUp, AlertTriangle, Users, Megaphone, Map, ClipboardList, MessageSquare, ArrowUpRight, Truck } from 'lucide-react';
import AnnouncementModal from '../components/ui/AnnouncementModal';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';
import { getDashboardStats, getRecentActivity, getAnalytics } from '../api/activity';
import { getOperators } from '../api/operators';

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ totalBins: 0, collectionsToday: 0, overdueBins: 0, activeCollectors: 0 });
  const [activity, setActivity] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [allActivity, setAllActivity] = useState([]);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
  const [operatorCounts, setOperatorCounts] = useState({ pending: 0, approved: 0, total: 0 });

  useEffect(() => {
    getOperators()
      .then((ops) => setOperatorCounts({
        total: ops.length,
        pending: ops.filter((o) => o.status === 'pending').length,
        approved: ops.filter((o) => o.status === 'approved').length,
      }))
      .catch(() => {});
  }, []);

  const fetchAllActivity = async () => {
    try {
      const data = await getRecentActivity(50);
      setAllActivity(data);
    } catch {
      // Leave the short list showing
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Charts load on their own so a failure there doesn't blank the stat cards
        getAnalytics().then(setAnalytics).catch((err) => console.error('Analytics fetch error:', err));
        const [dashStats, recentAct] = await Promise.all([
          getDashboardStats(),
          getRecentActivity(5),
        ]);
        setStats(dashStats);
        setActivity(recentAct);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    const dayDiff = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
    if (dayDiff === 0) return `${time} Today`;
    if (dayDiff === 1) return `${time} Yesterday`;
    return `${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}, ${time}`;
  };

  const trendData = analytics?.daily || [];
  const zoneData = (analytics?.zones || []).map((z) => ({ zone: z.zone, collections: z.collections7d }));

  // Today vs yesterday; no arrow when there's nothing to compare against
  const todayTrend = (() => {
    const { collectionsToday = 0, collectionsYesterday = 0 } = analytics?.totals || {};
    if (!collectionsYesterday) return null;
    const pct = Math.round(((collectionsToday - collectionsYesterday) / collectionsYesterday) * 100);
    return { text: `${pct >= 0 ? '+' : ''}${pct}% vs yesterday`, up: pct >= 0 };
  })();

  return (
    <div>
      {/* Quick Actions */}
      <div className="flex justify-end mb-4">
        <button
          onClick={() => setShowAnnouncement(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-all shadow-md hover:shadow-lg"
          style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #d97706 100%)' }}
        >
          <Megaphone size={16} />
          Send Announcement
        </button>
      </div>

      <AnnouncementModal isOpen={showAnnouncement} onClose={() => setShowAnnouncement(false)} />

      {/* Stat Cards — 2x2 grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <StatCard icon={<Trash2 size={20} />} label="Total Bins" value={stats.totalBins} color="green" />
        <StatCard icon={<TrendingUp size={20} />} label="Collected Today" value={stats.collectionsToday} trend={todayTrend?.text} trendUp={todayTrend?.up} color="blue" />
        <StatCard icon={<AlertTriangle size={20} />} label="Overdue Bins" value={stats.overdueBins} color="red" />
        <StatCard icon={<Users size={20} />} label="Active Collectors" value={stats.activeCollectors} color="green" />
      </div>

      {/* Private Operators summary */}
      <button
        onClick={() => navigate('/operators')}
        className="w-full flex items-center justify-between bg-white rounded-2xl border border-card-border p-5 shadow-card mb-8 hover:shadow-md transition-shadow text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
            <Truck size={22} />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900">Private Operators</h2>
            <p className="text-xs text-gray-400">
              {operatorCounts.approved} approved · {operatorCounts.total} total on the platform
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {operatorCounts.pending > 0 && (
            <span className="flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              {operatorCounts.pending} pending review
            </span>
          )}
          <ArrowUpRight size={18} className="text-gray-400" />
        </div>
      </button>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-8">
        {/* Collection Trends — Line Chart */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-card-border p-6 shadow-card">
          <h2 className="text-base font-bold text-gray-900 mb-1">Collection Trends</h2>
          <p className="text-xs text-gray-400 mb-3">Bins collected per day vs bins due on the schedule, last 7 days</p>
          <div className="flex items-center gap-4 mb-4">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent"></span>
              <span className="text-xs text-gray-400">Collections</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
              <span className="text-xs text-gray-400">Scheduled</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
              />
              <Line type="monotone" dataKey="actual" name="Collected" stroke="#2563eb" strokeWidth={2.5} dot={{ fill: '#2563eb', r: 4 }} />
              <Line type="monotone" dataKey="scheduled" name="Scheduled" stroke="#60a5fa" strokeWidth={2} strokeDasharray="6 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Collections per Zone — Bar */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-card-border p-6 shadow-card">
          <h2 className="text-base font-bold text-gray-900 mb-1">By Zone</h2>
          <p className="text-xs text-gray-400 mb-4">Collections in the last 7 days</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={zoneData} layout="vertical" margin={{ left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="zone" type="category" tick={{ fontSize: 11, fill: '#6b7280' }} width={85} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }} />
              <Bar dataKey="collections" fill="#2563eb" radius={[0, 8, 8, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-card-border p-6 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-bold text-gray-900">Recent Activity</h2>
            {showAll ? (
              <button onClick={() => setShowAll(false)} className="text-sm text-gray-400 font-medium hover:text-gray-600 transition-colors">Show Less</button>
            ) : (
              <button onClick={() => { setShowAll(true); fetchAllActivity(); }} className="text-sm text-accent font-semibold hover:underline flex items-center gap-1">
                View All <ArrowUpRight size={14} />
              </button>
            )}
          </div>
          <div className="space-y-1">
            {(showAll ? allActivity : activity).map((a, i) => (
              <div key={a._id || i} className="flex items-center gap-4 py-3 px-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center text-accent text-xs font-bold flex-shrink-0">
                  {(a.collector?.name || 'U').split(' ').map((n) => n[0]).join('')}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{a.collector?.name || 'Unknown'}</p>
                  <p className="text-xs text-gray-400">{a.bin?.binId || '—'} · {a.zone}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <Badge variant="success">Completed</Badge>
                  <p className="text-[10px] text-gray-400 mt-1">{formatTime(a.createdAt)}</p>
                </div>
              </div>
            ))}
            {activity.length === 0 && !loading && (
              <p className="text-center py-8 text-gray-400 text-sm">No recent activity</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-2xl border border-card-border p-6 shadow-card">
          <h2 className="text-base font-bold text-gray-900 mb-5">Quick Actions</h2>
          <div className="space-y-3">
            <button
              onClick={() => navigate('/map')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-card-border hover:bg-gray-50 transition-colors text-left"
            >
              <Map size={18} className="text-accent" />
              <span className="text-sm font-medium text-gray-700">Open Live Map</span>
            </button>
            <button
              onClick={() => navigate('/collectors')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-card-border hover:bg-gray-50 transition-colors text-left"
            >
              <Users size={18} className="text-accent" />
              <span className="text-sm font-medium text-gray-700">Manage Collectors</span>
            </button>
            <button
              onClick={() => navigate('/community-reports')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-card-border hover:bg-gray-50 transition-colors text-left"
            >
              <ClipboardList size={18} className="text-accent" />
              <span className="text-sm font-medium text-gray-700">Review Reports</span>
            </button>
            <button
              onClick={() => navigate('/chat')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-card-border hover:bg-gray-50 transition-colors text-left"
            >
              <MessageSquare size={18} className="text-accent" />
              <span className="text-sm font-medium text-gray-700">Open Chat</span>
            </button>
          </div>

          {/* Zone Health */}
          <h3 className="text-sm font-bold text-gray-900 mt-6 mb-1">Zone Health</h3>
          <p className="text-[11px] text-gray-400 mb-3">Share of bins below 80% full</p>
          {(analytics?.zones || []).map((z) => (
            <div key={z.zone} className="flex items-center gap-3 mb-2.5">
              <span className="text-sm text-gray-600 w-24 truncate">{z.zone}</span>
              <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                <div className={`h-2 rounded-full ${z.health < 60 ? 'bg-critical' : z.health < 90 ? 'bg-warning' : 'bg-accent'}`} style={{ width: `${z.health}%` }} />
              </div>
              <span className="text-xs font-semibold text-gray-700 w-9 text-right">{z.health}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
