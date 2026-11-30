import express, { Router } from 'express'

import {
	createTask,
	deleteTask,
	deleteTasks,
	getCounts,
	getTaskById,
	getTasks,
	resetTasks,
	setTaskStatus,
	updateTask
} from '#/services/taskService.js'
import type { TaskStatus } from '@task-manager/shared/types'

export const tasksRouter: Router = express.Router()

tasksRouter.get('/', (req, res) => {
	const { status, query = '' } = req.query
	res.json(getTasks(status as TaskStatus, query as string))
})

tasksRouter.post('/reset', (_req, res) => {
	resetTasks()
	res.json({ message: 'Tasks reset' })
})

tasksRouter.get('/count', (_req, res) => {
	res.json(getCounts())
})

tasksRouter.post('/', (req, res) => {
	const { title, description, status } = req.body

	const task = createTask({ title, description, status })

	return res.status(201).json(task)
})

tasksRouter.patch('/bulk-status', (req, res) => {
	const { ids, status } = req.body

	setTaskStatus(ids, status)

	res.json({ message: 'Tasks updated' })
})

tasksRouter.patch('/:id', (req, res) => {
	const taskId = req.params.id
	const { task } = getTaskById(taskId)

	const updatedTask = updateTask(task!, req.body)

	res.json(updatedTask)
})

tasksRouter.delete('/bulk', (req, res) => {
	const { ids } = req.body

	deleteTasks(ids)

	res.json({ message: 'Tasks deleted' })
})

tasksRouter.delete('/:id', (req, res) => {
	const taskId = req.params.id
	const { index } = getTaskById(taskId)

	deleteTask(index)

	res.json({ message: 'Task deleted' })
})
