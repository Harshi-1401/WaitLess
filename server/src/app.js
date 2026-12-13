import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import centreRoutes from './routes/centre.routes.js';
import tokenRoutes from './routes/token.routes.js';
import staffRoutes from './routes/staff.routes.js';
import adminRoutes from './routes/admin.routes.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/centres', centreRoutes);
app.use('/api/tokens', tokenRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', (_request, response) => response.status(404).json({ success: false, message: 'API endpoint was not found.' }));
app.use((error, _request, response, next) => {
  if (response.headersSent) return next(error);
  const status = error.type === 'entity.parse.failed' ? 400 : error.status === 413 ? 413 : 500;
  const message = status === 400 ? 'Request body must contain valid JSON.' : status === 413 ? 'Request body is too large.' : 'An unexpected server error occurred.';
  if (status === 500) console.error('Unhandled API error:', error.message);
  return response.status(status).json({ success: false, message });
});

export default app;
