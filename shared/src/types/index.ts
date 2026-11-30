import { taskStatus } from '#/constants/index.js'

export interface Task {
	id: string
	title: string
	description: string
	status: TaskStatus
	createdAt: string
}

export type CreateOrUpdateTask = Omit<Task, 'id' | 'createdAt'>

export type TaskStatus = (typeof taskStatus)[number]
