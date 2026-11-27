import express from 'express';
import cors from 'cors';
import { tasksRouter } from './routers/tasksRouter.js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();

app.get('/', (_req, res) => {
  res.send('Tasks API is running');
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: process.env.CORS_ORIGIN_URL,
}));

app.use('/api/tasks', tasksRouter);

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});