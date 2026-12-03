const pool = require('../config/db');

const STATUSES = ['PENDING', 'BOOKED', 'CANCELLED', 'PLANNED', 'COMPLETE'];
const RATINGS = ['EXCELLENT', 'GOOD', 'AVERAGE', 'POOR'];

// Columns the client is allowed to write, in INSERT/UPDATE order.
const FIELDS = [
  'destination',
  'year',
  'rating',
  'travel_date',
  'airline',
  'ap_code',
  'hotel',
  'status',
  'booking_code',
  'flight_itinerary',
  'hotel_itinerary',
  'flight_cost',
  'hotel_cost',
  'girl_cost',
  'total_cost',
  'notes',
];
const COST_FIELDS = ['flight_cost', 'hotel_cost', 'girl_cost', 'total_cost'];

// travel_date is returned as a plain 'YYYY-MM-DD' string so it can't shift a
// day when node-pg converts DATE columns to JS Dates in the server's timezone.
const RETURN_COLUMNS = ['id', ...FIELDS, 'created_at', 'updated_at']
  .map((c) => (c === 'travel_date' ? "to_char(travel_date, 'YYYY-MM-DD') AS travel_date" : c))
  .join(', ');

function validate(body) {
  if (body.status && !STATUSES.includes(body.status)) return `status must be one of: ${STATUSES.join(', ')}`;
  if (body.rating && !RATINGS.includes(body.rating)) return `rating must be one of: ${RATINGS.join(', ')}`;
  return null;
}

// Normalizes the request body into a value list matching FIELDS: blank strings
// become NULL, costs default to 0, and year falls back to the travel date's year.
function toValues(body) {
  return FIELDS.map((field) => {
    const value = body[field];
    if (COST_FIELDS.includes(field)) return value === '' || value == null ? 0 : Number(value);
    if (field === 'year') {
      if (value !== '' && value != null) return Number(value);
      return body.travel_date ? Number(String(body.travel_date).slice(0, 4)) : null;
    }
    return value === '' || value === undefined ? null : value;
  });
}

async function listTravels(req, res, next) {
  try {
    const { rows } = await pool.query(`SELECT ${RETURN_COLUMNS} FROM travels ORDER BY travels.travel_date DESC NULLS LAST, id DESC`);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function getTravel(req, res, next) {
  try {
    const { rows } = await pool.query(`SELECT ${RETURN_COLUMNS} FROM travels WHERE id = $1`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Travel record not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function createTravel(req, res, next) {
  try {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });
    if (!req.body.destination && !req.body.travel_date) {
      return res.status(400).json({ error: 'destination or travel_date is required' });
    }

    const placeholders = FIELDS.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await pool.query(
      `INSERT INTO travels (${FIELDS.join(', ')}) VALUES (${placeholders}) RETURNING ${RETURN_COLUMNS}`,
      toValues(req.body)
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// Full replace of the editable fields (the form always sends every field),
// so clearing a value in the UI actually clears it in the database.
async function updateTravel(req, res, next) {
  try {
    const error = validate(req.body);
    if (error) return res.status(400).json({ error });

    const assignments = FIELDS.map((field, i) => `${field} = $${i + 1}`).join(', ');
    const { rows } = await pool.query(
      `UPDATE travels SET ${assignments}, updated_at = now() WHERE id = $${FIELDS.length + 1} RETURNING ${RETURN_COLUMNS}`,
      [...toValues(req.body), req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Travel record not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deleteTravel(req, res, next) {
  try {
    const { rows } = await pool.query('DELETE FROM travels WHERE id = $1 RETURNING id', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Travel record not found' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { listTravels, getTravel, createTravel, updateTravel, deleteTravel, STATUSES, RATINGS };
