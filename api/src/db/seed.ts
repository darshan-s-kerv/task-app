import type { Task } from '@task-manager/shared/types'
import { pool } from './config.js'

const tasks: Omit<Task, 'id'>[] = [
	{
		title: 'Learn JavaScript',
		description: 'Practise fundamentals',
		status: 'Completed',
		createdAt: '2026-11-26T10:00:00.000Z'
	},
	{
		title: 'Build HTML page',
		description: 'Create form and table',
		status: 'Pending',
		createdAt: '2026-11-27T10:00:00.000Z'
	},
	{
		title: 'Learn closures',
		description: 'Create a counter',
		status: 'Pending',
		createdAt: '2026-11-28T10:00:00.000Z'
	}
]

async function seed() {
	try {
		await pool.query('BEGIN')

		for (const task of tasks) {
			const newTask: Task = {
				id: crypto.randomUUID(),
				...task
			}

			await pool.query(
				`INSERT INTO tasks (id, title, description, status, "createdAt")
				 VALUES ($1, $2, $3, $4, $5)
				 ON CONFLICT (id) DO NOTHING`,
				[
					newTask.id,
					newTask.title,
					newTask.description,
					newTask.status,
					newTask.createdAt
				]
			)
		}

		await pool.query('COMMIT')

		console.log('Database seeded successfully')
	} catch (error) {
		await pool.query('ROLLBACK')
		console.error('Seeding failed:', error)
		process.exitCode = 1
	} finally {
		await pool.end()
	}
}

seed()
