const API_URL = `${import.meta.env.VITE_API_URL}/api/tasks`

const elements = {
	form: document.querySelector('#task-form'),
	formHeading: document.querySelector('#form-heading'),
	title: document.querySelector('#title'),
	description: document.querySelector('#description'),
	status: document.querySelector('#status'),
	formError: document.querySelector('.form-error'),
	cancelEdit: document.querySelector('#cancel-edit'),
	search: document.querySelector('#search'),
	statusFilter: document.querySelector('#status-filter'),
	sort: document.querySelector('#sort'),
	applyFilter: document.querySelector('#apply-filter'),
	tableBody: document.querySelector('#task-table-body'),
	tableError: document.querySelector('.table-error'),
	selectAll: document.querySelector('#select-all'),
	selectionCount: document.querySelector('#selection-count'),
	totalCount: document.querySelector('#total-count'),
	pendingCount: document.querySelector('#pending-count'),
	completedCount: document.querySelector('#completed-count'),
	completeSelected: document.querySelector('#complete-selected'),
	reopenSelected: document.querySelector('#reopen-selected'),
	deleteSelected: document.querySelector('#delete-selected'),
	resetTasks: document.querySelector('#reset-tasks')
}

let editingTaskId = null
let loadedTasks = []
let visibleTasks = []
const selectedTaskIds = new Set()

async function request(path = '', options = {}) {
	let response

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

	const result = await response.json().catch(() => ({}))
	if (!response.ok) {
		throw new Error(result.message || `Request failed (${response.status}).`)
	}

	return result
}

function showError(element, message = '') {
	element.textContent = message
}

function setFormMode(task = null) {
	editingTaskId = task?.id ?? null
	elements.formHeading.textContent = task ? 'Edit task' : 'Add task'
	elements.form.querySelector('button[type="submit"]').textContent = task
		? 'Save changes'
		: 'Add task'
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

function sortTasks(tasks) {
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

function renderTasks(tasks) {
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
			request(path),
			request('/count')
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

		elements.totalCount.textContent = counts.total
		elements.pendingCount.textContent = counts.pending
		elements.completedCount.textContent = counts.completed
		renderTasks(tasks)
	} catch (error) {
		showError(elements.tableError, error.message)
	}
}

elements.form.addEventListener('submit', async (event) => {
	event.preventDefault()
	showError(elements.formError)

	const title = elements.title.value.trim()
	const description = elements.description.value.trim()
	const status = elements.status.value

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
		showError(elements.formError, error.message)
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
	if (!event.target.matches('.task-select')) return

	if (event.target.checked) {
		selectedTaskIds.add(event.target.dataset.id)
	} else {
		selectedTaskIds.delete(event.target.dataset.id)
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
	const button = event.target.closest('button[data-action]')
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
		showError(elements.tableError, error.message)
	}
})

async function updateSelectedTasks(status) {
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
		showError(elements.tableError, error.message)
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
		showError(elements.tableError, error.message)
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
		showError(elements.tableError, error.message)
	}
})

loadTasks()