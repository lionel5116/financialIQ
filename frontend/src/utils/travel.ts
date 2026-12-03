import type { Travel } from '../types';

// 'YYYY-MM-DD' -> 'M/D/YYYY' without going through Date (avoids timezone shifts).
export function formatTravelDate(value: string | null): string {
  if (!value) return '';
  const [y, m, d] = value.slice(0, 10).split('-');
  return `${Number(m)}/${Number(d)}/${y}`;
}

export function travelTotals(travels: Travel[]) {
  return travels.reduce(
    (acc, t) => {
      acc.flight += Number(t.flight_cost);
      acc.hotel += Number(t.hotel_cost);
      acc.total += Number(t.total_cost);
      return acc;
    },
    { flight: 0, hotel: 0, total: 0 }
  );
}
