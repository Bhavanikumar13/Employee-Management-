/**
 * departments.js - Department & Multi-Branch Manager
 * Tracks branches, departments, manager allocations, and headcount analytics.
 */

import { getAppState, saveAppState } from './state.js';
import { getTodayDateString } from './attendance.js';

// Get list of branches
export function getBranches() {
  const state = getAppState();
  return state.branches;
}

// Get list of departments
export function getDepartments() {
  const state = getAppState();
  return state.departments;
}

// Add a new branch
export function addBranch(name, code, address, managerName) {
  const state = getAppState();
  
  // Check for duplicate code
  const codeUpper = code.toUpperCase().trim();
  if (state.branches.some(b => b.code === codeUpper)) {
    return { success: false, message: `Branch code ${codeUpper} already exists.` };
  }

  const newBranch = {
    id: `br-${Date.now()}`,
    name,
    code: codeUpper,
    address,
    manager: managerName
  };

  state.branches.push(newBranch);

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Settings',
    text: `New office branch created: ${name} (${codeUpper}).`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Info'
  });

  saveAppState(state);
  return { success: true, branch: newBranch };
}

// Add a new department
export function addDepartment(name, code, managerName, budget) {
  const state = getAppState();
  
  const codeUpper = code.toUpperCase().trim();
  if (state.departments.some(d => d.code === codeUpper)) {
    return { success: false, message: `Department code ${codeUpper} already exists.` };
  }

  const newDept = {
    id: `dept-${codeUpper.toLowerCase()}`,
    name,
    code: codeUpper,
    manager: managerName,
    budget: parseFloat(budget) || 0
  };

  state.departments.push(newDept);

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Settings',
    text: `New department created: ${name} (${codeUpper}) with budget $${budget.toLocaleString()}.`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Info'
  });

  saveAppState(state);
  return { success: true, department: newDept };
}

// Get headcount stats by Department
export function getDepartmentHeadcountStats() {
  const state = getAppState();
  const stats = {};

  state.departments.forEach(dept => {
    stats[dept.id] = {
      id: dept.id,
      name: dept.name,
      code: dept.code,
      manager: dept.manager,
      budget: dept.budget,
      count: 0,
      totalSalary: 0
    };
  });

  state.employees.forEach(emp => {
    if (emp.status === 'Active' && stats[emp.department]) {
      stats[emp.department].count++;
      stats[emp.department].totalSalary += emp.salary;
    }
  });

  return Object.values(stats);
}

// Get headcount stats by Branch
export function getBranchHeadcountStats() {
  const state = getAppState();
  const stats = {};

  state.branches.forEach(br => {
    stats[br.id] = {
      id: br.id,
      name: br.name,
      code: br.code,
      manager: br.manager,
      count: 0
    };
  });

  state.employees.forEach(emp => {
    if (emp.status === 'Active' && stats[emp.branch]) {
      stats[emp.branch].count++;
    }
  });

  return Object.values(stats);
}

// Relocate employee (Change department/branch)
export function relocateEmployee(employeeId, newDepartmentId, newBranchId) {
  const state = getAppState();
  const empIndex = state.employees.findIndex(e => e.id === employeeId);

  if (empIndex === -1) {
    return { success: false, message: 'Employee not found.' };
  }

  const emp = state.employees[empIndex];
  const oldDept = emp.department;
  const oldBranch = emp.branch;

  emp.department = newDepartmentId;
  emp.branch = newBranchId;

  // Add system notifications & logs
  const dName = state.departments.find(d => d.id === newDepartmentId)?.name || newDepartmentId;
  const bName = state.branches.find(b => b.id === newBranchId)?.name || newBranchId;

  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Announcement',
    text: `Organizational Shift: ${emp.name} has been relocated to ${dName} at our ${bName} office.`,
    date: getTodayDateString(),
    read: false
  });

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Settings',
    text: `Relocated employee ${emp.name} (${employeeId}) from ${oldDept}/${oldBranch} to ${newDepartmentId}/${newBranchId}.`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Info'
  });

  saveAppState(state);
  return { success: true, employee: emp };
}
