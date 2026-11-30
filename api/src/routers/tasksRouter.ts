import express, { Router } from 'express'

import {
	createTask,
	deleteTask,
	deleteTasks,
	getCounts,
	getTaskById,
	getTasks,
	setTaskStatus,
	updateTask
} from '#/services/taskService.js'
import type { TaskStatus } from '@task-manager/shared/types'

export const tasksRouter: Router = express.Router()

tasksRouter.get('/', async (req, res) => {
	const { status = 'All', query = '' } = req.query
	res.json(await getTasks(status as TaskStatus | 'All', query as string))
})

tasksRouter.get('/count', async (_req, res) => {
	res.json(await getCounts())
})

tasksRouter.post('/', async (req, res) => {
	const { title, description, status } = req.body

	const task = await createTask({ title, description, status })

	return res.status(201).json(task)
})

tasksRouter.patch('/bulk-status', async (req, res) => {
	const { ids, status } = req.body

	await setTaskStatus(ids, status)

	res.json({ message: 'Tasks updated' })
})

tasksRouter.patch('/:id', async (req, res) => {
	const taskId = req.params.id
	const task = await getTaskById(taskId)

	const updatedTask = await updateTask(task.id, req.body)

	res.json(updatedTask)
})

tasksRouter.delete('/bulk', async (req, res) => {
	const { ids } = req.body

	await deleteTasks(ids)

	res.json({ message: 'Tasks deleted' })
})

tasksRouter.delete('/:id', async (req, res) => {
	const taskId = req.params.id
	const task = await getTaskById(taskId)

	await deleteTask(task.id)

	res.json({ message: 'Task deleted' })
})
