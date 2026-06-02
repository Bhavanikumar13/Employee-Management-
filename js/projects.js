/**
 * projects.js - Projects & Task Boards
 * Manages project lists, task allocations, Kanban boards, and overdue alert warnings.
 */

import { getAppState, saveAppState } from './state.js';
import { getTodayDateString } from './attendance.js';

// Get projects (filter by manager or active employee)
export function getProjects(employeeId = null, role = 'employee') {
  const state = getAppState();
  if (role === 'manager') {
    return state.projects.filter(p => p.managerId === employeeId);
  }
  return state.projects;
}

// Get tasks filtered by project or assignee
export function getTasks(projectId = null, assigneeId = null) {
  const state = getAppState();
  let filtered = state.tasks;
  if (projectId) {
    filtered = filtered.filter(t => t.projectId === projectId);
  }
  if (assigneeId) {
    filtered = filtered.filter(t => t.assigneeId === assigneeId);
  }
  return filtered;
}

// Create a new project
export function createProject(name, code, description, budget, deadline, managerId) {
  const state = getAppState();
  
  const newProject = {
    id: `proj-${Date.now()}`,
    name,
    code: code.toUpperCase().trim(),
    description,
    budget: parseFloat(budget) || 0,
    deadline,
    status: 'Active',
    managerId
  };

  state.projects.push(newProject);
  
  // Notification to Manager
  const mgr = state.employees.find(e => e.id === managerId);
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Project',
    text: `New project "${name}" has been initialized and assigned to ${mgr ? mgr.name : 'Manager'}.`,
    date: getTodayDateString(),
    read: false
  });

  saveAppState(state);
  return { success: true, project: newProject };
}

// Assign task to an employee
export function assignTask(projectId, title, assigneeId, priority, deadline, description = '') {
  const state = getAppState();
  
  const newTask = {
    id: `tsk-${Date.now()}`,
    projectId,
    title,
    assigneeId,
    priority,
    status: 'To-Do',
    deadline,
    description
  };

  state.tasks.push(newTask);

  // Notify Assignee
  const emp = state.employees.find(e => e.id === assigneeId);
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Task',
    text: `New Task Assigned: "${title}" by manager. Deadline: ${deadline}.`,
    date: getTodayDateString(),
    read: false
  });

  saveAppState(state);
  return { success: true, task: newTask };
}

// Update task status (Kanban flow)
export function updateTaskStatus(taskId, newStatus) {
  const state = getAppState();
  const task = state.tasks.find(t => t.id === taskId);

  if (!task) {
    return { success: false, message: 'Task not found.' };
  }

  const oldStatus = task.status;
  task.status = newStatus;

  // Notify project manager if completed
  if (newStatus === 'Completed' && oldStatus !== 'Completed') {
    const project = state.projects.find(p => p.id === task.projectId);
    if (project) {
      const assignee = state.employees.find(e => e.id === task.assigneeId);
      state.notifications.unshift({
        id: `not-${Date.now()}`,
        type: 'Task',
        text: `Task Completed: "${task.title}" by ${assignee ? assignee.name : 'Developer'}.`,
        date: getTodayDateString(),
        read: false
      });
    }
  }

  saveAppState(state);
  return { success: true, task };
}

// Check and trigger alerts for tasks past deadline (run on init)
export function checkForDelayedTasks() {
  const state = getAppState();
  const todayStr = getTodayDateString();
  const today = new Date(todayStr);
  let changed = false;

  state.tasks.forEach(task => {
    if (task.status !== 'Completed') {
      const dl = new Date(task.deadline);
      if (dl < today) {
        // Send alert if not already notified of delay (we can flag tasks or log it)
        const project = state.projects.find(p => p.id === task.projectId);
        const assignee = state.employees.find(e => e.id === task.assigneeId);
        
        // Simple deduplicated alert check
        const alertText = `DELAY ALERT: Task "${task.title}" assigned to ${assignee ? assignee.name : 'N/A'} is overdue (Deadline was ${task.deadline}).`;
        const alreadyNotified = state.notifications.some(n => n.text === alertText);
        
        if (!alreadyNotified) {
          state.notifications.unshift({
            id: `not-${Date.now()}-${task.id}`,
            type: 'Security', // Use high visibility type
            text: alertText,
            date: todayStr,
            read: false
          });
          changed = true;
        }
      }
    }
  });

  if (changed) {
    saveAppState(state);
  }
}
