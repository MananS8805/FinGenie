import express from 'express';
import helmet from 'helmet';
import cors = require('cors');
import * as dotenv from 'dotenv';
import authRoutes from './routes/auth';

dotenv.config();

if (!process.env.JWT_SECRET || !process.env.JWT_REFRESH_SECRET) {
  console.error("FATAL ERROR: JWT_SECRET and JWT_REFRESH_SECRET must be set in environment variables.");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'gateway', timestamp: new Date().toISOString() });
});

app.use('/auth', authRoutes);

app.listen(PORT, () => {
  console.log(`Gateway running on port ${PORT}`);
});

export default app;