import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import * as dotenv from 'dotenv';

dotenv.config();

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3001;

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'notification-service' });
});

// Endpoint called by expense service when new expense is created
app.post('/notify/expense', (req, res) => {
  const { user_id, expense } = req.body;
  
  // Emit to the specific user's room
  io.to(`user_${user_id}`).emit('expense.new', expense);
  
  res.json({ message: 'Notification sent' });
});

// Endpoint called when budget is exceeded
app.post('/notify/budget', (req, res) => {
  const { user_id, category, spent, limit } = req.body;
  
  io.to(`user_${user_id}`).emit('budget.exceeded', {
    category,
    spent,
    limit,
    message: `You have exceeded your ${category} budget!`
  });
  
  res.json({ message: 'Budget alert sent' });
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // User joins their personal room
  socket.on('join', (user_id: string) => {
    socket.join(`user_${user_id}`);
    console.log(`User ${user_id} joined their room`);
    socket.emit('joined', { message: `Connected to notifications for ${user_id}` });
  });

  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Notification service running on port ${PORT}`);
});