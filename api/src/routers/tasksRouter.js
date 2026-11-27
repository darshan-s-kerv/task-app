import express from 'express';

import {
    createTask,
    deleteTask,
    getCounts,
    getTaskById,
    getTasks,
    getTasksByStatus,
    resetTasks,
    search,
    updateTask
} from '../services/taskService.js';

export const tasksRouter = express.Router();

tasksRouter.get('/', (req, res) => {
    const { status } = req.query;

    if (status) {
        return res.json({
            tasks: getTasksByStatus(status),
            ...getCounts()
        });
    }

    return res.json({
        tasks: getTasks(),
        ...getCounts()
    });
});

tasksRouter.get('/search', (req, res) => {
    const { query = '' } = req.query;

    const results = getTasks().filter(task =>
        search(query, task.title, task.description)
    );

    res.json(results);
});

tasksRouter.get('/reset', (_req, res) => {
    resetTasks();
    res.json({ message: 'Tasks reset' });
});

tasksRouter.post('/', (req, res) => {
    const { title, description, status } = req.body;

    createTask(title, description, status);

    return res.status(201).json({
        message: 'Task created successfully'
    });
});

tasksRouter.patch('/bulk-status', (req, res) => {
    const { ids, status } = req.body;

    ids.forEach(id => {
        const { task } = getTaskById(id);

        updateTask(task, task.title, task.description, status);
    });

    res.json({ message: 'Tasks updated' });
});

tasksRouter.patch('/:id', (req, res) => {
    const taskId = req.params.id;
    const { task } = getTaskById(taskId);

    const { title, description, status } = req.body;

    updateTask(task, title, description, status);

    res.json({ message: 'Task updated' });
});

tasksRouter.delete('/bulk', (req, res) => {
    const { ids } = req.body;

    ids.forEach(id => {
        const { index } = getTaskById(id);
        deleteTask(index);
    });

    res.json({ message: 'Tasks deleted' });
});

tasksRouter.delete('/:id', (req, res) => {
    const taskId = req.params.id;
    const { index } = getTaskById(taskId);

    deleteTask(index);

    res.json({ message: 'Task deleted' });
});