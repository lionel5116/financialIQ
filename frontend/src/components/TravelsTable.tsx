import type { Travel, TravelStatus } from '../types';
import { formatCurrency } from '../utils/format';
import { formatTravelDate, travelTotals } from '../utils/travel';

interface TravelsTableProps {
  travels: Travel[];
  onEdit: (travel: Travel) => void;
  onDelete: (travel: Travel) => void;
}

const STATUS_CLASS: Record<TravelStatus, string> = {
  COMPLETE: 'bg-emerald-500/10 text-emerald-400',
  BOOKED: 'bg-sky-500/10 text-sky-400',
  PLANNED: 'bg-violet-500/10 text-violet-400',
  PENDING: 'bg-amber-500/10 text-amber-400',
  CANCELLED: 'bg-rose-500/10 text-rose-400',
};

export default function TravelsTable({ travels, onEdit, onDelete }: TravelsTableProps) {
  if (travels.length === 0) {
    return <p className="text-sm text-slate-500 py-8 text-center">No travel records yet. Add one to get started.</p>;
  }

  const totals = travelTotals(travels);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-slate-500 border-b border-white/5">
            <th className="py-2 pr-4 font-medium">Year</th>
            <th className="py-2 pr-4 font-medium">Travel Date</th>
            <th className="py-2 pr-4 font-medium">Airline</th>
            <th className="py-2 pr-4 font-medium">AP Code</th>
            <th className="py-2 pr-4 font-medium">Booking Code</th>
            <th className="py-2 pr-4 font-medium">Status</th>
            <th className="py-2 pr-4 font-medium text-right">Flight Cost</th>
            <th className="py-2 pr-4 font-medium text-right">Hotel Cost</th>
            <th className="py-2 pr-4 font-medium text-right">Total Cost</th>
            <th className="py-2 pr-4 font-medium">Rating</th>
            <th className="py-2 pl-4 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {travels.map((t) => (
            <tr key={t.id} className="border-b border-white/5 last:border-0" title={t.destination ?? undefined}>
              <td className="py-2.5 pr-4 text-slate-400">{t.year ?? '—'}</td>
              <td className="py-2.5 pr-4 font-medium text-white">{formatTravelDate(t.travel_date) || '—'}</td>
              <td className="py-2.5 pr-4 text-slate-400">{t.airline || '—'}</td>
              <td className="py-2.5 pr-4 text-slate-400">{t.ap_code || '—'}</td>
              <td className="py-2.5 pr-4 text-slate-400 font-mono text-xs">{t.booking_code || '—'}</td>
              <td className="py-2.5 pr-4">
                {t.status ? (
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_CLASS[t.status]}`}>{t.status}</span>
                ) : (
                  '—'
                )}
              </td>
              <td className="py-2.5 pr-4 text-right tabular-nums text-slate-400">{formatCurrency(t.flight_cost)}</td>
              <td className="py-2.5 pr-4 text-right tabular-nums text-slate-400">{formatCurrency(t.hotel_cost)}</td>
              <td className="py-2.5 pr-4 text-right font-medium tabular-nums text-white">{formatCurrency(t.total_cost)}</td>
              <td className="py-2.5 pr-4 text-slate-400">{t.rating || '—'}</td>
              <td className="py-2.5 pl-4 text-right whitespace-nowrap">
                <button onClick={() => onEdit(t)} className="text-emerald-400 hover:underline mr-3">
                  Edit
                </button>
                <button onClick={() => onDelete(t)} className="text-rose-400 hover:underline">
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-white/10">
            <td colSpan={6} className="pt-3 pr-4 font-semibold text-white">
              Total ({travels.length} {travels.length === 1 ? 'trip' : 'trips'})
            </td>
            <td className="pt-3 pr-4 text-right font-semibold tabular-nums text-white">{formatCurrency(totals.flight)}</td>
            <td className="pt-3 pr-4 text-right font-semibold tabular-nums text-white">{formatCurrency(totals.hotel)}</td>
            <td className="pt-3 pr-4 text-right font-semibold tabular-nums text-emerald-400">
              {formatCurrency(totals.total)}
            </td>
            <td colSpan={2} />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
