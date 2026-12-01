import { taskStatus } from '#/constants/index.js'

export interface Task {
	id: string
	title: string
	description: string
	status: TaskStatus
	createdAt: string
}

export type CreateTask = Omit<Task, 'id' | 'createdAt'>

export type UpdateTask = Partial<CreateTask>

export type TaskStatus = (typeof taskStatus)[number]

export type TaskCountByStatus = {
	[status in TaskStatus]: number
}
