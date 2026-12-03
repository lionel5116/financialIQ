import { useEffect, useMemo, useState } from 'react';
import TravelFormModal from '../components/TravelFormModal';
import TravelsTable from '../components/TravelsTable';
import * as travelsApi from '../services/travels';
import type { Travel as TravelRecord, TravelInput } from '../types';
import { exportToCsv } from '../utils/exportCsv';
import { exportToPdf } from '../utils/exportPdf';
import { formatCurrency } from '../utils/format';
import { formatTravelDate, travelTotals } from '../utils/travel';

const HEADERS = ['Year', 'Travel Date', 'Airline', 'AP Code', 'Booking Code', 'Status', 'Flight Cost', 'Hotel Cost', 'Total Cost', 'Rating'];

export default function Travel() {
  const [travels, setTravels] = useState<TravelRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TravelRecord | undefined>(undefined);
  const [yearFilter, setYearFilter] = useState('all');

  function load() {
    setLoading(true);
    travelsApi
      .fetchTravels()
      .then(setTravels)
      .catch(() => setError('Failed to load travel records. Is the backend running?'))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  const years = useMemo(
    () => [...new Set(travels.map((t) => t.year).filter((y): y is number => y !== null))].sort((a, b) => b - a),
    [travels]
  );
  const visible = yearFilter === 'all' ? travels : travels.filter((t) => String(t.year) === yearFilter);

  async function handleSubmit(input: TravelInput) {
    if (editing) {
      await travelsApi.updateTravel(editing.id, input);
    } else {
      await travelsApi.createTravel(input);
    }
    load();
  }

  async function handleDelete(t: TravelRecord) {
    const label = [t.destination, formatTravelDate(t.travel_date)].filter(Boolean).join(' — ');
    if (!confirm(`Delete travel record "${label || t.booking_code || t.id}"?`)) return;
    await travelsApi.deleteTravel(t.id);
    load();
  }

  function rowsFor(format: (v: number | string) => string) {
    const totals = travelTotals(visible);
    return [
      ...visible.map((t) => [
        t.year ?? '',
        formatTravelDate(t.travel_date),
        t.airline || '',
        t.ap_code || '',
        t.booking_code || '',
        t.status || '',
        format(t.flight_cost),
        format(t.hotel_cost),
        format(t.total_cost),
        t.rating || '',
      ]),
      ['Total', `${visible.length} trips`, '', '', '', '', format(totals.flight), format(totals.hotel), format(totals.total), ''],
    ];
  }

  const suffix = yearFilter === 'all' ? '' : `-${yearFilter}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Travel</h1>
          <p className="text-sm text-slate-500 mt-0.5">Trips, bookings and travel costs.</p>
        </div>
        <div className="flex gap-2">
          <select
            aria-label="Filter by year"
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className="px-3 py-2 text-sm rounded-md border border-white/10 bg-slate-900 text-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button
            onClick={() => exportToCsv(`travel${suffix}`, HEADERS, rowsFor((v) => Number(v).toFixed(2)))}
            disabled={visible.length === 0}
            className="px-3 py-2 text-sm font-medium rounded-md border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            onClick={() =>
              exportToPdf(
                `travel${suffix}`,
                yearFilter === 'all' ? 'Travel History' : `Travel History — ${yearFilter}`,
                HEADERS,
                rowsFor(formatCurrency)
              )
            }
            disabled={visible.length === 0}
            className="px-3 py-2 text-sm font-medium rounded-md border border-white/10 text-slate-300 hover:bg-white/5 disabled:opacity-50"
          >
            Export PDF
          </button>
          <button
            onClick={() => {
              setEditing(undefined);
              setModalOpen(true);
            }}
            className="px-3 py-2 text-sm font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-500"
          >
            Add Travel
          </button>
        </div>
      </div>

      <div className="bg-slate-800/60 rounded-xl border border-white/5 p-5">
        {loading ? (
          <p className="text-sm text-slate-500">Loading travel records...</p>
        ) : error ? (
          <p className="text-sm text-rose-400">{error}</p>
        ) : (
          <TravelsTable
            travels={visible}
            onEdit={(t) => {
              setEditing(t);
              setModalOpen(true);
            }}
            onDelete={handleDelete}
          />
        )}
      </div>

      {modalOpen && <TravelFormModal initial={editing} onClose={() => setModalOpen(false)} onSubmit={handleSubmit} />}
    </div>
  );
}
