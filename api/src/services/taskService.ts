import { tasks } from '#/data/index.js'
import { ApiError } from '#/errors/apiError.js'
import { taskStatus } from '@task-manager/shared/constants'
import type { CreateOrUpdateTask, Task } from '@task-manager/shared/types'

const initialTasks: Task[] = tasks.map((task) => ({ ...task }))

const validStatuses = new Set(taskStatus)

function validateStatus(status: Task['status']) {
	if (!validStatuses.has(status)) {
		throw new ApiError(400, 'Status must be Pending or Completed.')
	}
}

function validateTask(task: CreateOrUpdateTask) {
	if (typeof task.title !== 'string' || !task.title.trim()) {
		throw new ApiError(400, 'Title is required.')
	}
	if (typeof task.description !== 'string' || !task.description.trim()) {
		throw new ApiError(400, 'Description is required')
	}

	validateStatus(task.status)
}

function validateIds(ids: string[]): Set<string> {
	if (!Array.isArray(ids) || ids.length === 0) {
		throw new ApiError(400, 'At least one task ID is required.')
	}

	const existingIds = new Set(tasks.map((task) => task.id))

	if (ids.some((id) => !existingIds.has(id))) {
		throw new ApiError(404, 'One or more tasks were not found.')
	}

	return new Set(ids)
}

function validateQuery(query: string) {
	if (typeof query !== 'string') {
		throw new ApiError(400, 'Query must be a string.')
	}
}

export function createTask(newTask: CreateOrUpdateTask): Task {
	validateTask(newTask)
	const id = crypto.randomUUID()
	const task = {
		id,
		title: newTask.title.trim(),
		description: newTask.description.trim(),
		status: newTask.status,
		createdAt: new Date().toISOString()
	}
	tasks.push(task)
	return task
}

export function getTasks(status: Task['status'] | 'All', query: string = '') {
	if (status && status != 'All') {
		validateStatus(status)
	}

	validateQuery(query)

	let results: Task[] = tasks

	if (status && status != 'All') {
		results = results.filter((task) => task.status === status)
	}

	if (query) {
		results = results.filter((task) =>
			search(query, task.title, task.description)
		)
	}

	return results
}

export function getTaskById(id: Task['id']) {
	const taskIndex = tasks.findIndex((task) => task.id === id)
	if (taskIndex === -1) {
		throw new ApiError(404, `Task with id ${id} not found.`)
	}

	return { task: tasks[taskIndex], index: taskIndex }
}

export function updateTask(
	oldTask: Task,
	updates: Partial<CreateOrUpdateTask>
) {
	const { title, description, status } = updates

	if (title !== undefined) {
		if (typeof title !== 'string' || !title.trim()) {
			throw new ApiError(400, 'Title is required.')
		}

		oldTask.title = title.trim()
	}

	if (description !== undefined) {
		if (typeof description !== 'string' || !description.trim()) {
			throw new ApiError(400, 'Description is required.')
		}

		oldTask.description = description.trim()
	}

	if (status !== undefined) {
		validateStatus(status)
		oldTask.status = status
	}

	return oldTask
}

export function deleteTask(index: number) {
	tasks.splice(index, 1)
}

export function setTaskStatus(ids: string[], status: Task['status']) {
	const existingIds = validateIds(ids)
	validateStatus(status)
	tasks.forEach((task) => {
		if (existingIds.has(task.id)) {
			task.status = status
		}
	})
}

export function deleteTasks(ids: string[]) {
	const existingIds = validateIds(ids)
	for (let i = tasks.length - 1; i >= 0; i--) {
		if (existingIds.has(tasks[i]!.id)) {
			deleteTask(i)
		}
	}
}

export function resetTasks() {
	tasks.splice(0, tasks.length, ...initialTasks.map((task) => ({ ...task })))
}

export function getCounts() {
	return {
		total: tasks.length,
		pending: tasks.filter((task) => task.status === 'Pending').length,
		completed: tasks.filter((task) => task.status === 'Completed').length
	}
}

export function search(query: string, title: string, description: string = '') {
	const normalizedQuery = query.trim().toLowerCase()
	const text = `${title} ${description}`.toLowerCase()

	if (!normalizedQuery) return true

	return text.split(/\s+/).some((word) => word.startsWith(normalizedQuery))
}
