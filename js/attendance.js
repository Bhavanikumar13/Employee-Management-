/**
 * attendance.js - Attendance & Biometric Manager
 * Tracks daily check-ins, biometric simulation, late checks, and working hours.
 */

import { getAppState, saveAppState } from './state.js';

// Format date as YYYY-MM-DD based on local system time
export function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Get current HH:MM time
export function getCurrentTimeHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// Get today's attendance record for specific employee
export function getTodayAttendanceRecord(employeeId) {
  const state = getAppState();
  const today = getTodayDateString();
  return state.attendance.find(att => att.employeeId === employeeId && att.date === today);
}

// Check check-in status: returns 'out', 'in', or 'completed'
export function checkCheckInStatus(employeeId) {
  const record = getTodayAttendanceRecord(employeeId);
  if (!record) return 'out';
  if (record.checkIn && !record.checkOut) return 'in';
  return 'completed';
}

// Simulate Check-in with biometric and location tracking
export function performCheckIn(employeeId) {
  const state = getAppState();
  const today = getTodayDateString();
  const time = getCurrentTimeHHMM();
  
  // Double check if already checked in
  const existing = getTodayAttendanceRecord(employeeId);
  if (existing) {
    return { success: false, message: 'Already punched in for today.' };
  }

  // Calculate status (Late if check-in is after 09:00 AM)
  const hour = parseInt(time.split(':')[0], 10);
  const min = parseInt(time.split(':')[1], 10);
  const status = (hour > 9 || (hour === 9 && min > 0)) ? 'Late' : 'On-Time';

  // IP mock generator
  const ip = `192.168.1.${Math.floor(2 + Math.random() * 253)}`;

  // Create attendance log entry
  const newRecord = {
    id: `att-${Date.now()}`,
    employeeId,
    date: today,
    checkIn: time,
    checkOut: null,
    hours: 0,
    status,
    ip
  };

  state.attendance.push(newRecord);
  
  // Add notification
  const emp = state.employees.find(e => e.id === employeeId);
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Attendance',
    text: `${emp.name} punched in at ${time} (${status}).`,
    date: today,
    read: true
  });

  saveAppState(state);
  return { success: true, record: newRecord };
}

// Perform Check-out and calculate hours
export function performCheckOut(employeeId) {
  const state = getAppState();
  const record = getTodayAttendanceRecord(employeeId);

  if (!record || record.checkOut) {
    return { success: false, message: 'You must check-in before checking out, or you have already checked out.' };
  }

  const time = getCurrentTimeHHMM();
  record.checkOut = time;

  // Calculate total hours
  const startParts = record.checkIn.split(':').map(Number);
  const endParts = time.split(':').map(Number);

  const startMin = startParts[0] * 60 + startParts[1];
  const endMin = endParts[0] * 60 + endParts[1];

  let diffMin = endMin - startMin;
  if (diffMin < 0) diffMin += 24 * 60; // handle overnight shifts

  const hours = parseFloat((diffMin / 60).toFixed(2));
  record.hours = hours;

  // Notification update
  const emp = state.employees.find(e => e.id === employeeId);
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Attendance',
    text: `${emp.name} punched out at ${time}. Total hours: ${hours} hrs.`,
    date: getTodayDateString(),
    read: true
  });

  saveAppState(state);
  return { success: true, record };
}

// Compute metrics for specific employee
export function getEmployeeAttendanceStats(employeeId) {
  const state = getAppState();
  const records = state.attendance.filter(att => att.employeeId === employeeId);
  
  const presentDays = records.length;
  const totalHours = records.reduce((sum, r) => sum + (r.hours || 0), 0);
  const lateDays = records.filter(r => r.status === 'Late').length;
  const onTimeDays = records.filter(r => r.status === 'On-Time').length;
  
  // Calculate average hours per day
  const avgHours = presentDays > 0 ? parseFloat((totalHours / presentDays).toFixed(2)) : 0;
  
  // Calculate overtime (hours worked beyond 8 hours per day)
  const totalOvertime = records.reduce((sum, r) => {
    if (r.hours && r.hours > 8) {
      return sum + (r.hours - 8);
    }
    return sum;
  }, 0);

  return {
    presentDays,
    totalHours: parseFloat(totalHours.toFixed(2)),
    avgHours,
    lateDays,
    onTimeDays,
    overtime: parseFloat(totalOvertime.toFixed(2))
  };
}

// Get global stats for Dashboard Admin View
export function getGlobalAttendanceStats() {
  const state = getAppState();
  const today = getTodayDateString();
  
  const todayRecords = state.attendance.filter(r => r.date === today);
  const checkedInCount = todayRecords.filter(r => r.checkIn && !r.checkOut).length;
  const fullyCompletedCount = todayRecords.filter(r => r.checkOut).length;
  const activeCount = checkedInCount + fullyCompletedCount;
  
  const totalEmployees = state.employees.filter(e => e.status === 'Active').length;
  const absentCount = Math.max(0, totalEmployees - activeCount);
  
  const lateToday = todayRecords.filter(r => r.status === 'Late').length;
  const onTimeToday = todayRecords.filter(r => r.status === 'On-Time').length;

  return {
    totalEmployees,
    activeCount,
    checkedInCount,
    completedCount: fullyCompletedCount,
    absentCount,
    lateCount: lateToday,
    onTimeCount: onTimeToday,
    attendanceRate: totalEmployees > 0 ? Math.round((activeCount / totalEmployees) * 100) : 0
  };
}
