import type { Task, CreateOrUpdateTask } from '@task-manager/shared/types'
import { pool } from '#/db/config.js'

export async function createTask(task: CreateOrUpdateTask): Promise<Task> {
	const { rows } = await pool.query(
		`INSERT INTO tasks (title, description, status)
		 VALUES ($1, $2, $3)
		 RETURNING *`,
		[task.title, task.description, task.status]
	)

	return rows[0]
}

export async function getTasks(
	status: Task['status'] | 'All',
	query: string
): Promise<Task[]> {
	const values: unknown[] = []
	const conditions: string[] = []

	if (status !== 'All') {
		values.push(status)
		conditions.push(`status = $${values.length}`)
	}

	if (query) {
		values.push(query.trim().toLowerCase())
		conditions.push(`
			EXISTS (
				SELECT 1
				FROM regexp_split_to_table(
					lower(concat_ws(' ', title, description)),
					'[[:space:]]+'
				) AS word
				WHERE word LIKE $${values.length} || '%'
			)
		`)
	}

	const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

	const { rows } = await pool.query(
		`SELECT * FROM tasks ${where} ORDER BY "createdAt" DESC`,
		values
	)

	return rows
}

export async function getTaskById(id: Task['id']): Promise<Task | undefined> {
	const { rows } = await pool.query('SELECT * FROM tasks WHERE id = $1', [id])

	return rows[0] ?? undefined
}

export async function updateTask(
	id: Task['id'],
	updates: Partial<CreateOrUpdateTask>
): Promise<Task | undefined> {
	const columns: Record<string, unknown> = {
		title: updates.title,
		description: updates.description,
		status: updates.status
	}

	const entries = Object.entries(columns).filter(
		([, value]) => value !== undefined
	)

	if (!entries.length) {
		return getTaskById(id)
	}

	const setClause = entries
		.map(([column], index) => `${column} = $${index + 1}`)
		.join(', ')

	const values = entries.map(([, value]) => value)
	values.push(id)

	const { rows } = await pool.query(
		`UPDATE tasks
		 SET ${setClause}
		 WHERE id = $${values.length}
		 RETURNING *`,
		values
	)

	return rows[0] ?? undefined
}

export async function deleteTask(id: Task['id']): Promise<boolean> {
	const { rowCount } = await pool.query('DELETE FROM tasks WHERE id = $1', [id])

	return rowCount !== null && rowCount > 0
}

export async function setTaskStatus(
	ids: Task['id'][],
	status: Task['status']
): Promise<void> {
	await pool.query('UPDATE tasks SET status = $1 WHERE id = ANY($2::uuid[])', [
		status,
		ids
	])
}

export async function deleteTasks(ids: Task['id'][]): Promise<void> {
	await pool.query('DELETE FROM tasks WHERE id = ANY($1::uuid[])', [ids])
}

export async function getCounts() {
	const { rows } = await pool.query(`
		SELECT
			COUNT(*)::int AS total,
			COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending,
			COUNT(*) FILTER (WHERE status = 'Completed')::int AS completed
		FROM tasks
	`)

	return rows[0] as {
		total: number
		pending: number
		completed: number
	}
}

export async function getExistingIds(ids: string[]): Promise<string[]> {
	const { rows } = await pool.query(
		'SELECT id FROM tasks WHERE id = ANY($1::uuid[])',
		[ids]
	)

	return rows.map((row) => row.id)
}
