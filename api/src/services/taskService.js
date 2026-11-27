import { tasks } from "../data/index.js";
import { ApiError } from "../errors/apiError.js";

let initialTasks = tasks.map(task => ({ ...task }));

const validStatuses = new Set(["Pending", "Completed"]);

function validateStatus(status) {
    if (!validStatuses.has(status)) {
        throw new ApiError(400, "Status must be Pending or Completed.");
    }
}

function validateTask(title, description, status) {
    if (typeof title !== "string" || !title.trim()) {
        throw new ApiError(400, "Title is required.");
    }
    if (typeof description !== "string" || !description.trim()) {
        throw new ApiError(400, "Description must be text.");
    }

    validateStatus(status);
}

export function createTask(title, description = "", status = "Pending") {
    validateTask(title, description, status);
    const id = crypto.randomUUID();
    const task = { id, title: title.trim(), description: description.trim(), status };
    tasks.push(task);
}

export function getTasks() {
    return tasks;
}

export function getTasksByStatus(statusFilter) {
    validateStatus(statusFilter);
    return tasks
        .filter(task => task.status === statusFilter)
}

export function getTaskById(id) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex === -1) {
        throw new ApiError(404, `Task with id ${id} not found.`);
    }

    return { task: tasks[taskIndex], index: taskIndex };
}

export function updateTask(task, title, description, status) {
    validateTask(title, description, status);
    task.title = title.trim();
    task.description = description.trim();
    task.status = status;
}

export async function deleteTask(index) {
    tasks.splice(index, 1);
}

export async function setTaskStatus(ids, status) {
    tasks.forEach(task => {
        if (ids.includes(task.id)) {
            task.status = status;
        }
    });
}

export function deleteTasks(indexes) {
    tasks = tasks.filter((_, i) => !indexes.includes(i));
}

export function resetTasks() {
    tasks = initialTasks.map(task => ({ ...task }));
}

export function getCounts() {
    return {
        total: tasks.length,
        pending: tasks.filter(task => task.status === "Pending").length,
        completed: tasks.filter(task => task.status === "Completed").length
    };
}

export function search(query, title, description = "") {
    const search = query.trim().toLowerCase();
    const text = `${title} ${description}`.toLowerCase();

    if (!search) return true;

    return text.split(/\s+/).some(word => word.startsWith(search));
}
