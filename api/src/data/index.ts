import type { Task } from '@task-manager/shared/types'

export const tasks: Task[] = [
	{
		id: '1',
		title: 'Learn JavaScript',
		description: 'Practise fundamentals',
		status: 'Completed',
		createdAt: '2026-11-26T10:00:00.000Z'
	},
	{
		id: '2',
		title: 'Build HTML page',
		description: 'Create form and table',
		status: 'Pending',
		createdAt: '2026-11-27T10:00:00.000Z'
	},
	{
		id: '3',
		title: 'Learn closures',
		description: 'Create a counter',
		status: 'Pending',
		createdAt: '2026-11-28T10:00:00.000Z'
	}
]
