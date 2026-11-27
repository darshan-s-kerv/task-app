import express from 'express';

export const tasksRouter = express.Router();

tasksRouter.get('/', (req, res) => {
    const { status } = req.query;
  //TODO
});

tasksRouter.get('/:id', (req, res) => {
  const taskId = req.params.id;
  //TODO
});

tasksRouter.post('/', (req, res) => {
    //TODO
})

tasksRouter.patch('/:id', (req, res) => {
  const taskId = req.params.id;
  //TODO
});

tasksRouter.delete('/:id', (req, res) => {
  const taskId = req.params.id;
  //TODO
});