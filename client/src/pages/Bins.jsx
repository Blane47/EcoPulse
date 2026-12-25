import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import Badge from '../components/ui/Badge';
import ProgressBar from '../components/ui/ProgressBar';
import { getBins } from '../api/bins';
import { zones } from '../constants/zones';

export default function Bins({ onAddBin }) {
  const [binsData, setBinsData] = useState([]);
  const [total, setTotal] = useState(0);
  const [zoneFilter, setZoneFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const perPage = 5;
  // ?q= comes from the top-bar search (bin ID or location)
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setCurrentPage(1);
  }

  useEffect(() => {
    const fetchBins = async () => {
      setLoading(true);
      try {
        const params = { page: currentPage, limit: perPage };
        if (zoneFilter) params.zone = zoneFilter;
        if (typeFilter) params.type = typeFilter;
        if (statusFilter) params.status = statusFilter;
        if (q) params.q = q;

        const data = await getBins(params);
        setBinsData(data.bins || []);
        setTotal(data.total || 0);
      } catch (err) {
        console.error('Bins fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBins();
  }, [currentPage, zoneFilter, typeFilter, statusFilter, q]);

  const totalPages = Math.ceil(total / perPage);

  const formatLastCollected = (date) => {
    if (!date) return 'Never';
    const diff = Date.now() - new Date(date).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return `${Math.floor(diff / 60000)}min ago`;
    if (hours < 24) return `${hours}hr ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Waste Collection Points</h1>
          <p className="text-sm text-gray-500">Monitoring real-time fill levels and status across municipal zones.</p>
        </div>
        <button
          onClick={onAddBin}
          className="flex items-center gap-2 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md hover:shadow-lg"
          style={{ background: 'linear-gradient(135deg, #22c55e 0%, #15803d 100%)' }}
        >
          <Plus size={16} /> Add Bin
        </button>
      </div>

      {/* Two selects per row on phones, the status select taking the full second row */}
      {q && (
        <div className="mb-3">
          <span className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-green-50 border border-green-200 text-sm text-green-700">
            Results for “{q}”
            <button
              onClick={() => setSearchParams({})}
              className="p-0.5 rounded-full hover:bg-green-100"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:flex sm:items-center gap-3 mb-4">
        <select value={zoneFilter} onChange={(e) => { setZoneFilter(e.target.value); setCurrentPage(1); }} className="px-3 py-2 border border-card-border rounded-lg text-sm bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-accent/30">
          <option value="">All Zones</option>
          {zones.map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }} className="px-3 py-2 border border-card-border rounded-lg text-sm bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-accent/30">
          <option value="">All Types</option>
          <option>General</option>
          <option>Recyclable</option>
          <option>Organic</option>
        </select>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }} className="col-span-2 px-3 py-2 border border-card-border rounded-lg text-sm bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-accent/30">
          <option value="">All Status</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="optimal">Optimal</option>
          <option value="empty">Empty</option>
        </select>
      </div>

      <div className="bg-white rounded-card border border-card-border overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b border-card-border bg-gray-50/50">
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase">Bin ID</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase">Location</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase">Zone</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase">Type</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase w-40">Fill Level</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase">Last Collected</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-400 uppercase">Collector</th>
            </tr>
          </thead>
          <tbody>
            {binsData.map((bin) => (
              <tr key={bin._id} className="border-b border-card-border last:border-0 hover:bg-gray-50 transition-colors">
                <td className="py-3 px-4 font-mono font-semibold text-gray-900">{bin.binId}</td>
                <td className="py-3 px-4 text-gray-700">{bin.location}</td>
                <td className="py-3 px-4"><Badge variant="info">{bin.zone}</Badge></td>
                <td className="py-3 px-4 text-gray-600">{bin.type}</td>
                <td className="py-3 px-4"><ProgressBar value={bin.fillLevel} /></td>
                <td className="py-3 px-4 text-gray-500">{formatLastCollected(bin.lastCollected)}</td>
                <td className="py-3 px-4 text-gray-600">{bin.assignedCollector?.name || '—'}</td>
              </tr>
            ))}
            {binsData.length === 0 && !loading && (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">No bins found</td></tr>
            )}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-4 py-3 border-t border-card-border">
          <p className="text-xs text-gray-500">
            Showing {Math.min((currentPage - 1) * perPage + 1, total)}–{Math.min(currentPage * perPage, total)} of {total} items
          </p>
          <div className="flex gap-1">
            {Array.from({ length: totalPages }, (_, i) => (
              <button key={i} onClick={() => setCurrentPage(i + 1)} className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${currentPage === i + 1 ? 'bg-accent text-white' : 'text-gray-500 hover:bg-gray-100'}`}>
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
