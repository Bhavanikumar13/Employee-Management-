/**
 * leaves.js - Leave Request Workflow & Balances
 * Handles leave submission, manager approvals, comment logs, and balance updates.
 */

import { getAppState, saveAppState } from './state.js';

// Get leave history
export function getLeaveRequests(employeeId = null) {
  const state = getAppState();
  if (employeeId) {
    return state.leaves.filter(r => r.employeeId === employeeId);
  }
  return state.leaves;
}

// Get leave balances for an employee
export function getLeaveBalances(employeeId) {
  const state = getAppState();
  if (!state.leaveBalances[employeeId]) {
    // Seed default balance for new employees
    state.leaveBalances[employeeId] = { Annual: 18, Sick: 10, Casual: 7 };
    saveAppState(state);
  }
  return state.leaveBalances[employeeId];
}

// Calculate business days between two dates inclusive
export function calculateDaysBetween(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  
  // Diff in milliseconds
  const diffTime = end - start;
  if (diffTime < 0) return 0;
  
  // Total days inclusive
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays;
}

// Submit a new leave request
export function submitLeaveRequest(employeeId, type, startDate, endDate, reason) {
  const state = getAppState();
  const balances = getLeaveBalances(employeeId);
  const days = calculateDaysBetween(startDate, endDate);

  if (days <= 0) {
    return { success: false, message: 'Invalid date range. Start date must be before or equal to End date.' };
  }

  // Check if enough balance exists
  const currentBalance = balances[type] || 0;
  if (currentBalance < days) {
    return { success: false, message: `Insufficient leave balance. You requested ${days} days of ${type} leave, but only have ${currentBalance} days left.` };
  }

  const newRequest = {
    id: `lv-${Date.now()}`,
    employeeId,
    type,
    startDate,
    endDate,
    days,
    reason,
    status: 'Pending',
    requestedOn: new Date().toISOString().slice(0, 10)
  };

  state.leaves.unshift(newRequest);

  // Notify HR and Managers
  const emp = state.employees.find(e => e.id === employeeId);
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Leave Request',
    text: `${emp.name} submitted a request for ${days} days of ${type} leave.`,
    date: newRequest.requestedOn,
    read: false
  });

  saveAppState(state);
  return { success: true, request: newRequest };
}

// Approve or Reject leave requests
export function updateLeaveStatus(requestId, newStatus, reviewerUsername, comment = '') {
  const state = getAppState();
  const request = state.leaves.find(r => r.id === requestId);

  if (!request) {
    return { success: false, message: 'Leave request not found.' };
  }

  if (request.status !== 'Pending') {
    return { success: false, message: `Leave request has already been ${request.status.toLowerCase()}.` };
  }

  const employeeId = request.employeeId;
  const balances = getLeaveBalances(employeeId);

  if (newStatus === 'Approved') {
    const currentBalance = balances[request.type] || 0;
    if (currentBalance < request.days) {
      // Re-verify balance in case multiple requests overlapped
      request.status = 'Rejected';
      request.comment = 'System auto-rejection: Insufficient leave balance.';
      request.approvedBy = reviewerUsername;
      saveAppState(state);
      return { success: false, message: 'Leave rejected due to insufficient balance.' };
    }
    
    // Deduct leave balance
    balances[request.type] -= request.days;
  }

  request.status = newStatus;
  request.comment = comment;
  request.approvedBy = reviewerUsername;

  // Notify Employee
  const emp = state.employees.find(e => e.id === employeeId);
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Leave Update',
    text: `Your ${request.type} leave request for ${request.days} days was ${newStatus.toUpperCase()} by ${reviewerUsername}.`,
    date: new Date().toISOString().slice(0, 10),
    read: false
  });

  saveAppState(state);
  return { success: true, request };
}
