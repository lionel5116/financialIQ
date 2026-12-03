require('dotenv').config();

const express = require('express');
const cors = require('cors');

const accountsRouter = require('./routes/accounts');
const transactionsRouter = require('./routes/transactions');
const investmentsRouter = require('./routes/investments');
const recurringExpensesRouter = require('./routes/recurringExpenses');
const dashboardRouter = require('./routes/dashboard');
const notesRouter = require('./routes/notes');
const travelsRouter = require('./routes/travels');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// CLIENT_ORIGIN may be a single origin or a comma-separated list, e.g. to
// allow both http://localhost:5173 and a LAN IP like http://192.168.1.10:5173
// for testing from another device (iPad, phone) on the same network.
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((o) => o.trim());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/accounts', accountsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/investments', investmentsRouter);
app.use('/api/recurring-expenses', recurringExpensesRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/notes', notesRouter);
app.use('/api/travels', travelsRouter);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`FinancialIQ backend listening on port ${PORT}`);
});
