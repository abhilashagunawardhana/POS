const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const invoiceRoutes = require('./routes/invoiceRoutes.js');
const productRoutes = require('./routes/productRoutes.js');
const exchangeRoutes = require('./routes/exchangeRoutes.js');
const returnRoutes = require('./routes/returnRoutes.js');
const { initCronJobs } = require('./services/cronService');

dotenv.config();
connectDB();

const app = express();
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Routes
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/products', productRoutes);
app.use('/api/exchange', exchangeRoutes);
app.use('/api/returns', returnRoutes);

// Initialize cron jobs
initCronJobs();

// Healthcheck
app.get('/', (req, res) => {
  res.send('Jewellery POS API is live');
});

// Middleware
app.use(notFound);
app.use(errorHandler);

// Server
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
