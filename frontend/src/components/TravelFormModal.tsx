import { useState } from 'react';
import type { Travel, TravelInput, TravelRating, TravelStatus } from '../types';
import Modal from './Modal';

const TRAVEL_STATUSES: TravelStatus[] = ['PENDING', 'BOOKED', 'CANCELLED', 'PLANNED', 'COMPLETE'];
const TRAVEL_RATINGS: TravelRating[] = ['EXCELLENT', 'GOOD', 'AVERAGE', 'POOR'];
const AIRLINES = ['United', 'American', 'Spirit', 'Delta', 'Avianca', 'JetBlue', 'Southwest'];
const AP_CODES = ['MDE', 'SJO', 'BOG', 'CTG', 'LIM', 'PTY', 'CUN'];

const FIELD_CLASS =
  'w-full rounded-md border border-white/10 bg-slate-900 text-white px-3 py-2 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500';
const LABEL_CLASS = 'block text-sm font-medium text-slate-300 mb-1';

interface TravelFormModalProps {
  initial?: Travel;
  onClose: () => void;
  onSubmit: (input: TravelInput) => Promise<void>;
}

function str(value: string | number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

function sumCosts(...values: string[]): number {
  return values.reduce((sum, v) => sum + (Number(v) || 0), 0);
}

export default function TravelFormModal({ initial, onClose, onSubmit }: TravelFormModalProps) {
  const [destination, setDestination] = useState(str(initial?.destination));
  const [year, setYear] = useState(str(initial?.year));
  const [rating, setRating] = useState(str(initial?.rating));
  const [travelDate, setTravelDate] = useState(str(initial?.travel_date));
  const [airline, setAirline] = useState(str(initial?.airline));
  const [hotel, setHotel] = useState(str(initial?.hotel));
  const [status, setStatus] = useState(str(initial?.status));
  const [bookingCode, setBookingCode] = useState(str(initial?.booking_code));
  const [apCode, setApCode] = useState(str(initial?.ap_code));
  const [flightItinerary, setFlightItinerary] = useState(str(initial?.flight_itinerary));
  const [hotelItinerary, setHotelItinerary] = useState(str(initial?.hotel_itinerary));
  const [flightCost, setFlightCost] = useState(str(initial?.flight_cost ?? 0));
  const [hotelCost, setHotelCost] = useState(str(initial?.hotel_cost ?? 0));
  const [girlCost, setGirlCost] = useState(str(initial?.girl_cost ?? 0));
  const [totalCost, setTotalCost] = useState(str(initial?.total_cost ?? 0));
  const [notes, setNotes] = useState(str(initial?.notes));
  const [submitting, setSubmitting] = useState(false);

  // Total auto-sums the cost fields until the user types a total of their own.
  // Existing records whose total doesn't equal the sum (e.g. imported history
  // that included other expenses) start in "manual" mode so they aren't overwritten.
  const [totalIsManual, setTotalIsManual] = useState(
    initial ? Number(initial.total_cost) !== sumCosts(str(initial.flight_cost), str(initial.hotel_cost), str(initial.girl_cost)) : false
  );

  function handleCostChange(field: 'flight' | 'hotel' | 'girl', value: string) {
    const next = { flight: flightCost, hotel: hotelCost, girl: girlCost, [field]: value };
    if (field === 'flight') setFlightCost(value);
    if (field === 'hotel') setHotelCost(value);
    if (field === 'girl') setGirlCost(value);
    if (!totalIsManual) {
      setTotalCost(String(Math.round(sumCosts(next.flight, next.hotel, next.girl) * 100) / 100));
    }
  }

  function handleTravelDateChange(value: string) {
    setTravelDate(value);
    if (value && !year) setYear(value.slice(0, 4));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        destination: destination.trim() || null,
        year: year === '' ? null : Number(year),
        rating: (rating || null) as TravelRating | null,
        travel_date: travelDate || null,
        airline: airline.trim() || null,
        ap_code: apCode.trim().toUpperCase() || null,
        hotel: hotel.trim() || null,
        status: (status || null) as TravelStatus | null,
        booking_code: bookingCode.trim() || null,
        flight_itinerary: flightItinerary.trim() || null,
        hotel_itinerary: hotelItinerary.trim() || null,
        flight_cost: Number(flightCost) || 0,
        hotel_cost: Number(hotelCost) || 0,
        girl_cost: Number(girlCost) || 0,
        total_cost: Number(totalCost) || 0,
        notes: notes.trim() === '' ? null : notes,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={initial ? 'Edit Travel Details' : 'Add Travel Details'} onClose={onClose} size="xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="travel-destination" className={LABEL_CLASS}>
              Destination
            </label>
            <input
              id="travel-destination"
              required={!travelDate}
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-year" className={LABEL_CLASS}>
              Year
            </label>
            <input
              id="travel-year"
              type="number"
              min="1900"
              max="2100"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-rating" className={LABEL_CLASS}>
              Rating
            </label>
            <select id="travel-rating" value={rating} onChange={(e) => setRating(e.target.value)} className={FIELD_CLASS}>
              <option value="" />
              {TRAVEL_RATINGS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="travel-date" className={LABEL_CLASS}>
              Travel Date
            </label>
            <input
              id="travel-date"
              type="date"
              value={travelDate}
              onChange={(e) => handleTravelDateChange(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-airline" className={LABEL_CLASS}>
              Airline
            </label>
            <input
              id="travel-airline"
              list="travel-airline-options"
              value={airline}
              onChange={(e) => setAirline(e.target.value)}
              className={FIELD_CLASS}
            />
            <datalist id="travel-airline-options">
              {AIRLINES.map((a) => (
                <option key={a} value={a} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="travel-hotel" className={LABEL_CLASS}>
              Hotel
            </label>
            <input id="travel-hotel" value={hotel} onChange={(e) => setHotel(e.target.value)} className={FIELD_CLASS} />
          </div>
          <div>
            <label htmlFor="travel-status" className={LABEL_CLASS}>
              Status
            </label>
            <select id="travel-status" value={status} onChange={(e) => setStatus(e.target.value)} className={FIELD_CLASS}>
              <option value="" />
              {TRAVEL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="travel-booking" className={LABEL_CLASS}>
              Booking Code
            </label>
            <input
              id="travel-booking"
              value={bookingCode}
              onChange={(e) => setBookingCode(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-apcode" className={LABEL_CLASS}>
              APT Code
            </label>
            <input
              id="travel-apcode"
              list="travel-apcode-options"
              maxLength={10}
              value={apCode}
              onChange={(e) => setApCode(e.target.value.toUpperCase())}
              className={FIELD_CLASS}
            />
            <datalist id="travel-apcode-options">
              {AP_CODES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label htmlFor="travel-flight-itinerary" className={LABEL_CLASS}>
              Flight Itinerary
            </label>
            <input
              id="travel-flight-itinerary"
              value={flightItinerary}
              onChange={(e) => setFlightItinerary(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-hotel-itinerary" className={LABEL_CLASS}>
              Hotel Itinerary
            </label>
            <input
              id="travel-hotel-itinerary"
              value={hotelItinerary}
              onChange={(e) => setHotelItinerary(e.target.value)}
              className={FIELD_CLASS}
            />
          </div>

          <div>
            <label htmlFor="travel-flight-cost" className={LABEL_CLASS}>
              Flight Cost
            </label>
            <input
              id="travel-flight-cost"
              type="number"
              step="0.01"
              value={flightCost}
              onChange={(e) => handleCostChange('flight', e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-hotel-cost" className={LABEL_CLASS}>
              Hotel Cost
            </label>
            <input
              id="travel-hotel-cost"
              type="number"
              step="0.01"
              value={hotelCost}
              onChange={(e) => handleCostChange('hotel', e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-girl-cost" className={LABEL_CLASS}>
              Girl Cost
            </label>
            <input
              id="travel-girl-cost"
              type="number"
              step="0.01"
              value={girlCost}
              onChange={(e) => handleCostChange('girl', e.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div>
            <label htmlFor="travel-total-cost" className={LABEL_CLASS}>
              Total Cost
              {!totalIsManual && <span className="ml-1 text-xs font-normal text-slate-500">(auto)</span>}
            </label>
            <input
              id="travel-total-cost"
              type="number"
              step="0.01"
              value={totalCost}
              onChange={(e) => {
                setTotalIsManual(true);
                setTotalCost(e.target.value);
              }}
              className={FIELD_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="travel-notes" className={LABEL_CLASS}>
            Notes
          </label>
          <textarea
            id="travel-notes"
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={FIELD_CLASS}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-md text-slate-400 hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {initial ? 'Save' : 'Add Travel'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
