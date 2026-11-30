import type { Task, TaskStatus } from '@task-manager/shared/types'

const API_URL = `${import.meta.env.VITE_API_URL}/api/tasks`

function getElement<T extends HTMLElement>(selector: string): T {
	const element = document.querySelector<T>(selector)
	if (!element) throw new Error(`Missing required element: ${selector}`)
	return element
}

const elements = {
	form: getElement<HTMLFormElement>('#task-form'),
	formHeading: getElement<HTMLElement>('#form-heading'),
	title: getElement<HTMLInputElement>('#title'),
	description: getElement<HTMLInputElement>('#description'),
	status: getElement<HTMLSelectElement>('#status'),
	formError: getElement<HTMLElement>('.form-error'),
	cancelEdit: getElement<HTMLButtonElement>('#cancel-edit'),
	search: getElement<HTMLInputElement>('#search'),
	statusFilter: getElement<HTMLSelectElement>('#status-filter'),
	sort: getElement<HTMLSelectElement>('#sort'),
	applyFilter: getElement<HTMLButtonElement>('#apply-filter'),
	tableBody: getElement<HTMLTableSectionElement>('#task-table-body'),
	tableError: getElement<HTMLElement>('.table-error'),
	selectAll: getElement<HTMLInputElement>('#select-all'),
	selectionCount: getElement<HTMLElement>('#selection-count'),
	totalCount: getElement<HTMLElement>('#total-count'),
	pendingCount: getElement<HTMLElement>('#pending-count'),
	completedCount: getElement<HTMLElement>('#completed-count'),
	completeSelected: getElement<HTMLButtonElement>('#complete-selected'),
	reopenSelected: getElement<HTMLButtonElement>('#reopen-selected'),
	deleteSelected: getElement<HTMLButtonElement>('#delete-selected'),
	resetTasks: getElement<HTMLButtonElement>('#reset-tasks')
}

let editingTaskId: string | null = null
let loadedTasks: Task[] = []
let visibleTasks: Task[] = []
const selectedTaskIds: Set<string> = new Set()

interface TaskCounts {
	total: number
	pending: number
	completed: number
}

function getErrorMessage(error: unknown): string {
	return error instanceof Error
		? error.message
		: 'An unexpected error occurred.'
}

async function request<T = unknown>(
	path = '',
	options: RequestInit = {}
): Promise<T> {
	let response: Response

	try {
		response = await fetch(`${API_URL}${path}`, {
			...options,
			headers: {
				...(options.body ? { 'Content-Type': 'application/json' } : {}),
				...options.headers
			}
		})
	} catch {
		throw new Error('Unable to connect to the task service. Please try again.')
	}

	const result = (await response.json().catch(() => ({}))) as T & {
		message?: string
	}

	if (!response.ok) {
		throw new Error(result.message || `Request failed (${response.status}).`)
	}

	return result
}

function showError(element: HTMLElement, message = '') {
	element.textContent = message
}

function setFormMode(task: Task | null = null) {
	editingTaskId = task?.id ?? null
	elements.formHeading.textContent = task ? 'Edit task' : 'Add task'
	const submitButton = elements.form.querySelector<HTMLButtonElement>(
		'button[type="submit"]'
	)
	if (!submitButton) throw new Error('Missing task form submit button.')
	submitButton.textContent = task ? 'Save changes' : 'Add task'
	elements.cancelEdit.hidden = !task

	if (task) {
		elements.title.value = task.title
		elements.description.value = task.description
		elements.status.value = task.status
	} else {
		elements.form.reset()
	}
}

function updateSelectionSummary() {
	const selectedCount = selectedTaskIds.size
	elements.selectionCount.textContent = `${selectedCount} task${selectedCount === 1 ? '' : 's'} selected`

	const visibleSelectedCount = visibleTasks.filter((task) =>
		selectedTaskIds.has(task.id)
	).length
	elements.selectAll.checked =
		visibleTasks.length > 0 && visibleSelectedCount === visibleTasks.length
	elements.selectAll.indeterminate =
		visibleSelectedCount > 0 && visibleSelectedCount < visibleTasks.length
}

function sortTasks(tasks: Task[]): Task[] {
	const sortBy = elements.sort.value
	const sortedTasks = [...tasks]

	if (sortBy === 'Title') {
		return sortedTasks.sort((first, second) =>
			first.title.localeCompare(second.title)
		)
	}

	if (sortBy === 'Newest') {
		return sortedTasks.sort(
			(first, second) =>
				new Date(second.createdAt).getTime() -
				new Date(first.createdAt).getTime()
		)
	}

	if (sortBy === 'Oldest') {
		return sortedTasks.sort(
			(first, second) =>
				new Date(first.createdAt).getTime() -
				new Date(second.createdAt).getTime()
		)
	}

	return sortedTasks
}

function renderTasks(tasks: Task[]) {
	visibleTasks = sortTasks(tasks)
	elements.tableBody.replaceChildren()

	if (visibleTasks.length === 0) {
		const row = document.createElement('tr')
		const cell = document.createElement('td')
		cell.className = 'empty-state'
		cell.colSpan = 4
		cell.textContent = 'No tasks found.'
		row.append(cell)
		elements.tableBody.append(row)
		updateSelectionSummary()
		return
	}

	for (const task of visibleTasks) {
		const row = document.createElement('tr')
		const checkboxCell = document.createElement('td')
		const checkbox = document.createElement('input')
		checkbox.type = 'checkbox'
		checkbox.className = 'task-select'
		checkbox.dataset.id = task.id
		checkbox.checked = selectedTaskIds.has(task.id)
		checkbox.setAttribute('aria-label', `Select ${task.title}`)
		checkboxCell.append(checkbox)

		const taskCell = document.createElement('td')
		taskCell.className = 'task-cell'
		const title = document.createElement('strong')
		title.textContent = task.title
		const description = document.createElement('span')
		description.textContent = task.description
		taskCell.append(title, description)

		const statusCell = document.createElement('td')
		const badge = document.createElement('span')
		badge.className = `status-badge${task.status === 'Completed' ? ' completed' : ''}`
		badge.textContent = task.status
		statusCell.append(badge)

		const actionsCell = document.createElement('td')
		actionsCell.className = 'row-actions'
		const editButton = document.createElement('button')
		editButton.type = 'button'
		editButton.className = 'text-button'
		editButton.dataset.action = 'edit'
		editButton.dataset.id = task.id
		editButton.textContent = 'Edit'
		const separator = document.createElement('span')
		separator.className = 'action-separator'
		separator.textContent = '|'
		const deleteButton = document.createElement('button')
		deleteButton.type = 'button'
		deleteButton.className = 'text-button'
		deleteButton.dataset.action = 'delete'
		deleteButton.dataset.id = task.id
		deleteButton.textContent = 'Delete'
		actionsCell.append(editButton, separator, deleteButton)

		row.append(checkboxCell, taskCell, statusCell, actionsCell)
		elements.tableBody.append(row)
	}

	updateSelectionSummary()
}

async function loadTasks() {
	showError(elements.tableError)
	const query = elements.search.value.trim()
	const status = elements.statusFilter.value

	const params = new URLSearchParams()

	if (status !== 'All') {
		params.set('status', status)
	}

	if (query) {
		params.set('query', query)
	}

	const path = params.size ? `?${params}` : ''

	try {
		const [tasks, counts] = await Promise.all([
			request<Task[]>(path),
			request<TaskCounts>('/count')
		])

		if (!Array.isArray(tasks)) {
			throw new Error('The task service returned an invalid task list.')
		}

		loadedTasks = tasks
		const currentTaskIds = new Set(tasks.map((task) => task.id))
		for (const id of selectedTaskIds) {
			if (!currentTaskIds.has(id) && !query && status === 'All') {
				selectedTaskIds.delete(id)
			}
		}

		elements.totalCount.textContent = String(counts.total)
		elements.pendingCount.textContent = String(counts.pending)
		elements.completedCount.textContent = String(counts.completed)
		renderTasks(tasks)
	} catch (error) {
		showError(elements.tableError, getErrorMessage(error))
	}
}

elements.form.addEventListener('submit', async (event) => {
	event.preventDefault()
	showError(elements.formError)

	const title = elements.title.value.trim()
	const description = elements.description.value.trim()
	const status = elements.status.value as TaskStatus

	if (!title) {
		showError(elements.formError, 'Title is required.')
		elements.title.focus()
		return
	}
	if (!description) {
		showError(elements.formError, 'Description is required.')
		elements.description.focus()
		return
	}

	const task = { title, description, status }
	try {
		if (editingTaskId) {
			await request(`/${encodeURIComponent(editingTaskId)}`, {
				method: 'PATCH',
				body: JSON.stringify(task)
			})
		} else {
			await request('', {
				method: 'POST',
				body: JSON.stringify(task)
			})
		}

		setFormMode()
		await loadTasks()
	} catch (error) {
		showError(elements.formError, getErrorMessage(error))
	}
})

elements.cancelEdit.addEventListener('click', () => {
	showError(elements.formError)
	setFormMode()
})

elements.applyFilter.addEventListener('click', loadTasks)
elements.search.addEventListener('keydown', (event) => {
	if (event.key === 'Enter') {
		event.preventDefault()
		loadTasks()
	}
})
elements.sort.addEventListener('change', () => {
	renderTasks(loadedTasks)
})

elements.tableBody.addEventListener('change', (event) => {
	const target = event.target
	if (!(target instanceof HTMLInputElement) || !target.matches('.task-select'))
		return

	if (target.checked) {
		if (target.dataset.id) selectedTaskIds.add(target.dataset.id)
	} else {
		if (target.dataset.id) selectedTaskIds.delete(target.dataset.id)
	}
	updateSelectionSummary()
})

elements.selectAll.addEventListener('change', () => {
	for (const task of visibleTasks) {
		if (elements.selectAll.checked) {
			selectedTaskIds.add(task.id)
		} else {
			selectedTaskIds.delete(task.id)
		}
	}
	renderTasks(loadedTasks)
})

elements.tableBody.addEventListener('click', async (event) => {
	const target = event.target
	if (!(target instanceof Element)) return
	const button = target.closest<HTMLButtonElement>('button[data-action]')
	if (!button) return

	const task = visibleTasks.find((item) => item.id === button.dataset.id)
	if (!task) return

	showError(elements.tableError)
	if (button.dataset.action === 'edit') {
		showError(elements.formError)
		setFormMode(task)
		elements.title.focus()
		return
	}

	try {
		await request(`/${encodeURIComponent(task.id)}`, { method: 'DELETE' })
		selectedTaskIds.delete(task.id)
		if (editingTaskId === task.id) setFormMode()
		await loadTasks()
	} catch (error) {
		showError(elements.tableError, getErrorMessage(error))
	}
})

async function updateSelectedTasks(status: TaskStatus) {
	if (selectedTaskIds.size === 0) {
		showError(elements.tableError, 'Select at least one task first.')
		return
	}

	showError(elements.tableError)
	try {
		await request('/bulk-status', {
			method: 'PATCH',
			body: JSON.stringify({ ids: [...selectedTaskIds], status })
		})
		selectedTaskIds.clear()
		await loadTasks()
	} catch (error) {
		showError(elements.tableError, getErrorMessage(error))
	}
}

elements.completeSelected.addEventListener('click', () =>
	updateSelectedTasks('Completed')
)
elements.reopenSelected.addEventListener('click', () =>
	updateSelectedTasks('Pending')
)
elements.deleteSelected.addEventListener('click', async () => {
	if (selectedTaskIds.size === 0) {
		showError(elements.tableError, 'Select at least one task first.')
		return
	}

	showError(elements.tableError)
	try {
		await request('/bulk', {
			method: 'DELETE',
			body: JSON.stringify({ ids: [...selectedTaskIds] })
		})
		selectedTaskIds.clear()
		await loadTasks()
	} catch (error) {
		showError(elements.tableError, getErrorMessage(error))
	}
})

elements.resetTasks.addEventListener('click', async () => {
	if (!confirm('Are you sure you want to reset all tasks?')) return

	showError(elements.tableError)
	showError(elements.formError)

	try {
		await request('/reset', { method: 'POST' })

		selectedTaskIds.clear()
		setFormMode()

		elements.search.value = ''
		elements.statusFilter.value = 'All'

		await loadTasks()
	} catch (error) {
		showError(elements.tableError, getErrorMessage(error))
	}
})

loadTasks()
