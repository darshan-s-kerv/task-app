import { initialTasks } from "./data/index.js";

let tasks = initialTasks.map(task => ({ ...task }));

const validStatuses = new Set(["Pending", "Completed"]);

function validateTask(title, description, status) {
    if (typeof title !== "string" || !title.trim()) {
        throw new Error("Title is required.");
    }
    if (typeof description !== "string" || !title.trim()) {
        throw new Error("Description must be text.");
    }
    if (!validStatuses.has(status)) {
        throw new Error("Status must be Pending or Completed.");
    }
}

export async function createTask(title, description = "", status = "Pending") {
    validateTask(title, description, status);
    const id = crypto.randomUUID();
    const task = { id, title: title.trim(), description: description.trim(), status };
    tasks.push(task);
}

export function getTasks() {
    return tasks;
}

export async function getTasksByStatus(statusFilter) {
    return tasks
        .filter(task => task.status === statusFilter)
}

export async function updateTask(id, title, description = "", status = "Pending") {
    validateTask(title, description, status);
    const task = tasks.find(item => item.id === id);
    task.title = title.trim();
    task.description = description.trim();
    task.status = status;
}

export async function deleteTask(id) {
    const index = tasks.findIndex(task => task.id === id);
    const [deleted] = tasks.splice(index, 1);
    return deleted
}

export async function setTaskStatus(ids, status) {
    tasks.forEach(task => {
        if (ids.includes(task.id)) {
            task.status = status;
        }
    });

    return getTasks();
}

export function deleteTasks(ids) {
    tasks = tasks.filter(task => !ids.includes(task.id));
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
