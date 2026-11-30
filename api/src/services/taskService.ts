import { ApiError } from '#/errors/apiError.js'
import { taskStatus } from '@task-manager/shared/constants'
import type { CreateOrUpdateTask, Task } from '@task-manager/shared/types'
import * as taskRepository from '#/repositories/taskRepository.js'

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

async function validateIds(ids: unknown): Promise<string[]> {
	if (
		!Array.isArray(ids) ||
		ids.length === 0 ||
		!ids.every((id) => typeof id === 'string')
	) {
		throw new ApiError(400, 'At least one valid task ID is required.')
	}

	const uniqueIds = [...new Set(ids)]

	const uuidRegex =
		/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

	if (!uniqueIds.every((id) => uuidRegex.test(id))) {
		throw new ApiError(400, 'One or more task IDs are invalid.')
	}

	const existingIds = await taskRepository.getExistingIds(uniqueIds)

	if (existingIds.length !== uniqueIds.length) {
		throw new ApiError(404, 'One or more tasks were not found.')
	}

	return uniqueIds
}

function validateQuery(query: string) {
	if (typeof query !== 'string') {
		throw new ApiError(400, 'Query must be a string.')
	}
}

export async function createTask(newTask: CreateOrUpdateTask): Promise<Task> {
	validateTask(newTask)

	return await taskRepository.createTask({
		title: newTask.title.trim(),
		description: newTask.description.trim(),
		status: newTask.status
	})
}

export async function getTasks(
	status: Task['status'] | 'All',
	query: string = ''
): Promise<Task[]> {
	if (status && status !== 'All') {
		validateStatus(status)
	}

	validateQuery(query)

	return await taskRepository.getTasks(status, query)
}

export async function getTaskById(id: Task['id']): Promise<Task> {
	const task = await taskRepository.getTaskById(id)

	if (!task) {
		throw new ApiError(404, `Task with id ${id} not found.`)
	}

	return task
}

export async function updateTask(
	id: Task['id'],
	updates: Partial<CreateOrUpdateTask>
): Promise<Task> {
	const { title, description, status } = updates

	if (title !== undefined) {
		if (typeof title !== 'string' || !title.trim()) {
			throw new ApiError(400, 'Title is required.')
		}

		updates.title = title.trim()
	}

	if (description !== undefined) {
		if (typeof description !== 'string' || !description.trim()) {
			throw new ApiError(400, 'Description is required.')
		}

		updates.description = description.trim()
	}

	if (status !== undefined) {
		validateStatus(status)
	}

	const task = await taskRepository.updateTask(id, updates)

	if (!task) {
		throw new ApiError(404, `Task with id ${id} not found.`)
	}

	return task
}

export async function deleteTask(id: Task['id']): Promise<void> {
	const deleted = await taskRepository.deleteTask(id)

	if (!deleted) {
		throw new ApiError(404, `Task with id ${id} not found.`)
	}
}

export async function setTaskStatus(
	ids: string[],
	status: Task['status']
): Promise<void> {
	validateStatus(status)
	validateIds(ids)

	await taskRepository.setTaskStatus(ids, status)
}

export async function deleteTasks(ids: string[]): Promise<void> {
	validateIds(ids)

	await taskRepository.deleteTasks(ids)
}

export async function getCounts() {
	return await taskRepository.getCounts()
}

export function search(query: string, title: string, description: string = '') {
	const normalizedQuery = query.trim().toLowerCase()
	const text = `${title} ${description}`.toLowerCase()

	if (!normalizedQuery) return true

	return text.split(/\s+/).some((word) => word.startsWith(normalizedQuery))
}
