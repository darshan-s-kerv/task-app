import { ApiError } from '#/errors/apiError.js'
import { taskStatus } from '@task-manager/shared/constants'
import type { CreateTask, Task, UpdateTask } from '@task-manager/shared/types'
import * as taskRepository from '#/repositories/taskRepository.js'

export function validateStatus(status: Task['status']) {
	const validStatuses = new Set(taskStatus)
	if (!validStatuses.has(status)) {
		throw new ApiError(400, 'Status must be Pending or Completed.')
	}
}

export function validateTitle(title: string) {
	if (typeof title !== 'string' || !title.trim()) {
		throw new ApiError(400, 'Title is required.')
	}
}

export function validateDescription(description: string) {
	if (typeof description !== 'string' || !description.trim()) {
		throw new ApiError(400, 'Description is required.')
	}
}

export function validateTask(task: CreateTask | UpdateTask) {
	validateTitle(task.title!)
	validateDescription(task.description!)
	validateStatus(task.status!)
}

export async function validateIds(ids: unknown): Promise<string[]> {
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

export function validateQuery(query: string) {
	if (typeof query !== 'string') {
		throw new ApiError(400, 'Query must be a string.')
	}
}
