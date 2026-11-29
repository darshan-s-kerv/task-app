import { tasks } from '#/data/index.js'
import { ApiError } from '#/errors/apiError.js'

const initialTasks = tasks.map((task) => ({ ...task }))

const validStatuses = new Set(['Pending', 'Completed'])

function validateStatus(status) {
	if (!validStatuses.has(status)) {
		throw new ApiError(400, 'Status must be Pending or Completed.')
	}
}

function validateTask(title, description, status) {
	if (typeof title !== 'string' || !title.trim()) {
		throw new ApiError(400, 'Title is required.')
	}
	if (typeof description !== 'string' || !description.trim()) {
		throw new ApiError(400, 'Description is required')
	}

	validateStatus(status)
}

function validateIds(ids) {
	if (!Array.isArray(ids) || ids.length === 0) {
		throw new ApiError(400, 'At least one task ID is required.')
	}

	const existingIds = new Set(tasks.map((task) => task.id))

	if (ids.some((id) => !existingIds.has(id))) {
		throw new ApiError(404, 'One or more tasks were not found.')
	}

	return new Set(ids)
}

function validateQuery(query) {
	if (typeof query !== 'string') {
		throw new ApiError(400, 'Query must be a string.')
	}
}

export function createTask(title, description, status = 'Pending') {
	validateTask(title, description, status)
	const id = crypto.randomUUID()
	const task = {
		id,
		title: title.trim(),
		description: description.trim(),
		status,
		createdAt: new Date().toISOString()
	}
	tasks.push(task)
	return task
}

export function getTasks(status, query = '') {
	if (status && status !== 'All') {
		validateStatus(status)
	}

	validateQuery(query)

	let results = tasks

	if (status && status !== 'All') {
		results = results.filter((task) => task.status === status)
	}

	if (query) {
		results = results.filter((task) =>
			search(query, task.title, task.description)
		)
	}

	return results
}

export function getTaskById(id) {
	const taskIndex = tasks.findIndex((task) => task.id === id)
	if (taskIndex === -1) {
		throw new ApiError(404, `Task with id ${id} not found.`)
	}

	return { task: tasks[taskIndex], index: taskIndex }
}


export function updateTask(task, updates) {
	const { title, description, status } = updates

	if (title !== undefined) {
		if (typeof title !== 'string' || !title.trim()) {
			throw new ApiError(400, 'Title is required.')
		}

		task.title = title.trim()
	}

	if (description !== undefined) {
		if (typeof description !== 'string' || !description.trim()) {
			throw new ApiError(400, 'Description is required.')
		}

		task.description = description.trim()
	}

	if (status !== undefined) {
		validateStatus(status)
		task.status = status
	}

	return task
}


export function deleteTask(index) {
	tasks.splice(index, 1)
}

export function setTaskStatus(ids, status) {
	const existingIds = validateIds(ids)
	validateStatus(status)
	tasks.forEach((task) => {
		if (existingIds.has(task.id)) {
			task.status = status
		}
	})
}

export function deleteTasks(ids) {
	const existingIds = validateIds(ids)
	for (let i = tasks.length - 1; i >= 0; i--) {
		if (existingIds.has(tasks[i].id)) {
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

export function search(query, title, description = '') {
	const normalizedQuery = query.trim().toLowerCase()
	const text = `${title} ${description}`.toLowerCase()

	if (!normalizedQuery) return true

	return text.split(/\s+/).some((word) => word.startsWith(normalizedQuery))
}