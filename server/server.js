import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import personRoutes from './routes/personRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / Postman / curl requests with no Origin header, plus configured Vite origins
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+$/.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', message: 'SplitEasy API is running' });
});

app.use('/api/people', personRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/group', groupRoutes);

app.use(notFound);
app.use(errorHandler);

export async function startServer() {
  try {
    await connectDB();
    const server = app.listen(PORT, () => {
      console.log(`SplitEasy server listening on http://localhost:${PORT}`);
    });
    return server;
  } catch (error) {
    console.error('Failed to start SplitEasy server:', error.message);
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
