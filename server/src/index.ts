import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes.js';
import todoRoutes from './routes/todo.routes.js';
import eventRoutes from './routes/event.routes.js';
import timeLogRoutes from './routes/timeLog.routes.js';
import noteRoutes from './routes/note.routes.js';
import recurringTemplateRoutes from './routes/recurringTemplate.routes.js';
import plannedScheduleRoutes from './routes/plannedSchedule.routes.js';
import planGenerationRoutes from './routes/planGeneration.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/todos', todoRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/time-logs', timeLogRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/recurring-templates', recurringTemplateRoutes);
app.use('/api/planned-schedules', plannedScheduleRoutes);
app.use('/api/plan-generation', planGenerationRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Time Management API is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
