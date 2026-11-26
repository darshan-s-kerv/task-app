import "./style.css";
import {
    createTask,
    getTasks,
    updateTask,
    deleteTask,
    setTaskStatus,
    deleteTasks,
    resetTasks,
    getCounts,
    search
} from "./taskService.js";

const taskForm = document.querySelector("#task-form");
taskForm.noValidate = true;
const formHeading = document.querySelector("#form-heading");
const titleInput = document.querySelector("#title");
const descriptionInput = document.querySelector("#description");
const statusSelect = document.querySelector("#status");
const submitButton = taskForm.querySelector('button[type="submit"]');
const cancelButton = document.querySelector("#cancel-edit");
const formError = taskForm.querySelector(".form-error");
const totalCount = document.querySelector("#total-count");
const pendingCount = document.querySelector("#pending-count");
const completedCount = document.querySelector("#completed-count");
const searchInput = document.querySelector("#search");
const statusFilter = document.querySelector("#status-filter");
const sortSelect = document.querySelector("#sort");
const applyButton = document.querySelector("#apply-filter");
const selectionCount = document.querySelector("#selection-count");
const completeSelected = document.querySelector("#complete-selected");
const reopenSelected = document.querySelector("#reopen-selected");
const deleteSelected = document.querySelector("#delete-selected");
const tableError = document.querySelector(".table-error");
const selectAll = document.querySelector("#select-all");
const tbody = document.querySelector("#task-table-body");

let editingId = null;
const selectedIds = new Set();
let activeQuery = "";
let activeStatus = "All";
let activeSort = "Newest";

function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function renderCounts() {
    const totals = getCounts();
    totalCount.textContent = String(totals.total);
    pendingCount.textContent = String(totals.pending);
    completedCount.textContent = String(totals.completed);
}

function getVisibleTasks() {
    let visible = getTasks().filter(task =>
        search(activeQuery, task.title, task.description) &&
        (activeStatus === "All" || task.status === activeStatus)
    );
    if (activeSort === "Newest") visible.sort((a, b) => b.id - a.id || b.id - a.id);
    if (activeSort === "Oldest") visible.sort((a, b) => a.id - b.id);
    if (activeSort === "Title") {
        visible.sort((a, b) =>
            a.title.localeCompare(b.title, undefined, { sensitivity: "base" }) || a.id - b.id
        );
    }
    return visible;
}

function pruneSelection() {
    const existingIds = new Set(getTasks().map(task => task.id));
    const visibleIds = new Set(getVisibleTasks().map(task => task.id));
    for (const id of [...selectedIds]) {
        if (!existingIds.has(id) || !visibleIds.has(id)) selectedIds.delete(id);
    }
}

function updateSelectionBar(visibleTasks) {
    selectionCount.textContent = `${selectedIds.size} task${selectedIds.size === 1 ? "" : "s"} selected`;
    const allVisibleSelected = visibleTasks.length > 0 &&
        visibleTasks.every(task => selectedIds.has(task.id));
    selectAll.checked = allVisibleSelected;
    selectAll.indeterminate = !allVisibleSelected &&
        visibleTasks.some(task => selectedIds.has(task.id));
}

function renderTable() {
    pruneSelection();
    const visibleTasks = getVisibleTasks();
    tbody.replaceChildren();

    if (!visibleTasks.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 4;
        cell.className = "empty-state";
        cell.textContent = "No tasks found.";
        row.append(cell);
        tbody.append(row);
    } else {
        visibleTasks.forEach(task => {
            const row = document.createElement("tr");
            row.dataset.id = String(task.id);

            const checkCell = el("td", "check-column");
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.dataset.action = "select";
            checkbox.dataset.id = String(task.id);
            checkbox.checked = selectedIds.has(task.id);
            checkCell.append(checkbox);

            const taskCell = el("td", "task-cell");
            taskCell.append(el("strong", "", `#${task.id} ${task.title}`));
            if (task.description) taskCell.append(el("span", "", task.description));

            const statusCell = el("td", "");
            const statusBadge = el("span", `status-badge ${task.status.toLowerCase()}`, task.status);
            statusCell.append(statusBadge);

            const actionsCell = el("td", "row-actions");
            const editButton = el("button", "text-button", "Edit");
            editButton.type = "button";
            editButton.dataset.action = "edit";
            editButton.dataset.id = String(task.id);
            const toggleButton = el("button", "text-button", task.status === "Completed" ? "Reopen" : "Complete");
            toggleButton.type = "button";
            toggleButton.dataset.action = "toggle";
            toggleButton.dataset.id = String(task.id);
            const deleteButton = el("button", "text-button", "Delete");
            deleteButton.type = "button";
            deleteButton.dataset.action = "delete";
            deleteButton.dataset.id = String(task.id);
            actionsCell.append(editButton, el("span", "action-separator", "·"), toggleButton, el("span", "action-separator", "·"), deleteButton);
            row.append(checkCell, taskCell, statusCell, actionsCell);
            tbody.append(row);
        });
    }
    updateSelectionBar(visibleTasks);
}

function renderAll() {
    renderCounts();
    renderTable();
}

function resetForm() {
    editingId = null;
    taskForm.reset();
    statusSelect.value = "Pending";
    formHeading.textContent = "Add task";
    submitButton.textContent = "Add task";
    cancelButton.hidden = true;
    formError.textContent = "";
    titleInput.removeAttribute("aria-invalid");
}

function showFormError(message) {
    formError.textContent = message;
    titleInput.setAttribute("aria-invalid", "true");
}

taskForm.addEventListener("submit", async event => {
    event.preventDefault();
    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const status = statusSelect.value;
    if (!title) {
        showFormError("Title is required and cannot be blank.");
        titleInput.focus();
        return;
    }
    if (!["Pending", "Completed"].includes(status)) {
        showFormError("Status must be Pending or Completed.");
        return;
    }
    try {
        if (editingId === null) {
            await createTask(title, description, status);
        } else {
            await updateTask(editingId, title, description, status);
        }
        tableError.textContent = "";
        resetForm();
        renderAll();
    } catch (error) {
        showFormError(error.message);
    }
});

cancelButton.addEventListener("click", resetForm);

applyButton.addEventListener("click", () => {
    activeQuery = searchInput.value.trim();
    activeStatus = statusFilter.value;
    activeSort = sortSelect.value;
    selectedIds.clear();
    tableError.textContent = "";
    renderAll();
});

tbody.addEventListener("change", event => {
    const target = event.target;
    if (target.matches('input[data-action="select"]')) {
        const id = Number(target.dataset.id);
        if (target.checked) selectedIds.add(id);
        else selectedIds.delete(id);
        tableError.textContent = "";
        renderTable();
    }
});

selectAll.addEventListener("change", () => {
    const visibleTasks = getVisibleTasks();
    if (selectAll.checked) {
        visibleTasks.forEach(task => selectedIds.add(task.id));
    } else {
        visibleTasks.forEach(task => selectedIds.delete(task.id));
    }
    tableError.textContent = "";
    renderTable();
});

tbody.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = Number(button.dataset.id);
    if (!Number.isInteger(id) || id <= 0) {
        tableError.textContent = "Invalid task ID.";
        return;
    }
    const action = button.dataset.action;

    if (action === "edit") {
        const task = getTasks().find(item => item.id === id);
        if (!task) {
            tableError.textContent = "Task not found.";
            return;
        }
        editingId = id;
        titleInput.value = task.title;
        descriptionInput.value = task.description;
        statusSelect.value = task.status;
        formHeading.textContent = "Edit task";
        submitButton.textContent = "Save changes";
        cancelButton.hidden = false;
        formError.textContent = "";
        titleInput.focus();
    }

    if (action === "toggle") {
        const task = getTasks().find(item => item.id === id);
        if (!task) {
            tableError.textContent = "Task not found.";
            return;
        }
        try {
            const nextStatus = task.status === "Completed" ? "Pending" : "Completed";
            await setTaskStatus([id], nextStatus);
            if (editingId === id) statusSelect.value = nextStatus;
            tableError.textContent = "";
            renderAll();
        } catch (error) {
            tableError.textContent = error.message;
        }
    }

    if (action === "delete") {
        if (!window.confirm("Delete this task?")) return;
        try {
            await deleteTask(id);
            selectedIds.delete(id);
            if (editingId === id) resetForm();
            tableError.textContent = "";
            renderAll();
        } catch (error) {
            tableError.textContent = error.message;
        }
    }
});

async function runBulk(status) {
    const ids = [...selectedIds];
    if (!ids.length) {
        tableError.textContent = "Select at least one task.";
        return;
    }
    if (ids.some(id => !Number.isInteger(id) || id <= 0)) {
        tableError.textContent = "Invalid bulk task selection.";
        return;
    }
    try {
        await setTaskStatus(ids, status);
        selectedIds.clear();
        tableError.textContent = "";
        if (editingId !== null) {
            const editedTask = getTasks().find(task => task.id === editingId);
            if (editedTask) statusSelect.value = editedTask.status;
            else resetForm();
        }
        renderAll();
    } catch (error) {
        tableError.textContent = error.message;
    }
}

completeSelected.addEventListener("click", () => runBulk("Completed"));
reopenSelected.addEventListener("click", () => runBulk("Pending"));
deleteSelected.addEventListener("click", async () => {
    const ids = [...selectedIds];
    if (!ids.length) {
        tableError.textContent = "Select at least one task.";
        return;
    }
    if (ids.some(id => !Number.isInteger(id) || id <= 0)) {
        tableError.textContent = "Invalid bulk task selection.";
        return;
    }
    if (!window.confirm("Delete selected tasks?")) return;
    try {
        deleteTasks(ids);
        ids.forEach(id => selectedIds.delete(id));
        if (editingId !== null && !getTasks().some(task => task.id === editingId)) resetForm();
        tableError.textContent = "";
        renderAll();
    } catch (error) {
        tableError.textContent = error.message;
    }
});

window.addEventListener("beforeunload", resetTasks);
renderAll();