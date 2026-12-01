import { ApiError } from '#/errors/apiError.js'
import type { CreateTask, Task, UpdateTask } from '@task-manager/shared/types'
import * as taskRepository from '#/repositories/taskRepository.js'
import {
	validateDescription,
	validateIds,
	validateQuery,
	validateStatus,
	validateTask,
	validateTitle
} from './validations.js'

export async function createTask(newTask: CreateTask): Promise<Task> {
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
	updates: UpdateTask
): Promise<Task> {
	const { title, description, status } = updates

	if (title !== undefined) {
		validateTitle(title)
		updates.title = title.trim()
	}

	if (description !== undefined) {
		validateDescription(description)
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
