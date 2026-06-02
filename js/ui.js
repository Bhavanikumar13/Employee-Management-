/**
 * ui.js - SPA Render Engine & DOM Controller
 * Populates widgets, renders data grids, manages Kanban movements, and updates SVG charts dynamically.
 */

import { getAppState, saveAppState } from './state.js';
import * as Auth from './auth.js';
import * as Attendance from './attendance.js';
import * as Leaves from './leaves.js';
import * as Payroll from './payroll.js';
import * as Performance from './performance.js';
import * as Projects from './projects.js';
import * as Departments from './departments.js';
import * as Security from './security.js';
import * as Reports from './reports.js';

// Show notification toast alerts
export function showToast(message, type = 'success') {
  const toast = document.getElementById('global-toast');
  if (!toast) return;
  
  toast.className = `alert-toast ${type} active`;
  toast.innerHTML = `
    <span>${type === 'success' ? '⚡' : type === 'danger' ? '⚠️' : 'ℹ️'}</span>
    <div>${message}</div>
  `;

  setTimeout(() => {
    toast.classList.remove('active');
  }, 4000);
}

// Open modal handler
export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.add('active');
}

// Close modal handler
export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.classList.remove('active');
}

// Format currency
const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);

// Update Header Profile card
export function updateProfileWidget() {
  const user = Auth.getCurrentUser();
  const avatarEl = document.getElementById('header-avatar');
  const nameEl = document.getElementById('header-user-name');
  const roleEl = document.getElementById('header-user-role');
  const widget = document.getElementById('quick-status-widget');

  if (user) {
    if (avatarEl) avatarEl.src = user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face';
    if (nameEl) nameEl.textContent = user.name;
    if (roleEl) roleEl.textContent = user.role.toUpperCase() + ` - ${user.designation}`;

    // Update punch status dot indicator
    if (widget) {
      const punchStatus = Attendance.checkCheckInStatus(user.id);
      const dot = widget.querySelector('.pulse-dot');
      const text = widget.querySelector('.status-text');

      if (punchStatus === 'in') {
        dot.className = 'pulse-dot active';
        text.textContent = 'Active (Clocked In)';
      } else if (punchStatus === 'completed') {
        dot.className = 'pulse-dot';
        text.textContent = 'Shift Completed';
      } else {
        dot.className = 'pulse-dot';
        text.textContent = 'Offline (Clocked Out)';
      }
    }
  }
}

// Populate Notifications Dropdown List
export function renderNotificationsDropdown() {
  const state = getAppState();
  const list = document.getElementById('notifications-list');
  const unreadBadge = document.getElementById('notifications-unread-badge');
  if (!list) return;

  const unreadCount = state.notifications.filter(n => !n.read).length;
  if (unreadBadge) {
    unreadBadge.style.display = unreadCount > 0 ? 'block' : 'none';
    unreadBadge.textContent = unreadCount;
  }

  if (state.notifications.length === 0) {
    list.innerHTML = `<div style="padding: 12px; text-align: center; color: var(--text-muted); font-size:12px;">No notifications.</div>`;
    return;
  }

  list.innerHTML = state.notifications.map(n => `
    <div class="notification-item ${n.read ? '' : 'unread'}" data-id="${n.id}">
      <div style="display:flex; justify-content:space-between; margin-bottom: 4px;">
        <strong style="color:var(--accent-blue);">${n.type}</strong>
        <span style="color:var(--text-muted); font-size:10px;">${n.date}</span>
      </div>
      <div style="color:var(--text-primary); line-height: 1.3;">${n.text}</div>
    </div>
  `).join('');

  // Handle read on click
  list.querySelectorAll('.notification-item').forEach(item => {
    item.addEventListener('click', () => {
      const id = item.dataset.id;
      const notif = state.notifications.find(n => n.id === id);
      if (notif) {
        notif.read = true;
        saveAppState(state);
        renderNotificationsDropdown();
      }
    });
  });
}

// 1. Dashboard Tab Render (role-based overview metrics)
export function renderDashboardTab() {
  const user = Auth.getCurrentUser();
  const state = getAppState();
  const dashboardCanvas = document.getElementById('dashboard-canvas-content');
  if (!dashboardCanvas) return;

  if (!user) return;

  // Header metric layout depend on roles
  if (user.role === 'admin' || user.role === 'hr') {
    const globalAtt = Attendance.getGlobalAttendanceStats();
    const pendingLeaves = state.leaves.filter(l => l.status === 'Pending').length;
    const currentMonthSalary = state.payrollHistory
      .filter(p => p.month === 'May 2026') // Filter to current cycle
      .reduce((sum, p) => sum + p.netPay, 0);

    dashboardCanvas.innerHTML = `
      <div class="metrics-grid">
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Total Workforce</span>
            <span class="val">${globalAtt.totalEmployees}</span>
          </div>
          <div class="icon-wrapper blue-glow">👥</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Daily Attendance Rate</span>
            <span class="val">${globalAtt.attendanceRate}%</span>
          </div>
          <div class="icon-wrapper green-glow">📊</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Pending Leaves</span>
            <span class="val">${pendingLeaves}</span>
          </div>
          <div class="icon-wrapper orange-glow">🗓️</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">May Payroll Expenses</span>
            <span class="val">${formatCurrency(currentMonthSalary || 32675)}</span>
          </div>
          <div class="icon-wrapper purple-glow">💵</div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="glass-card">
          <div class="card-header"><span class="card-title">Salary Distribution by Department</span></div>
          <div id="salary-chart-container" style="height:250px;"></div>
        </div>
        <div class="glass-card">
          <div class="card-header"><span class="card-title">Daily Office Attendance Trends</span></div>
          <div id="attendance-chart-container" style="height:250px;"></div>
        </div>
      </div>

      <div class="glass-card" style="margin-top: 24px;">
        <div class="card-header"><span class="card-title">Active Branch Overview</span></div>
        <div class="table-wrapper">
          <table class="ems-table">
            <thead>
              <tr>
                <th>Branch Name</th>
                <th>Branch Code</th>
                <th>Branch Manager</th>
                <th>Branch Address</th>
                <th>Active Employees</th>
              </tr>
            </thead>
            <tbody>
              ${Departments.getBranchHeadcountStats().map(b => `
                <tr>
                  <td><strong>${b.name}</strong></td>
                  <td><span class="badge badge-info">${b.code}</span></td>
                  <td>${b.manager}</td>
                  <td>${b.address || 'N/A'}</td>
                  <td><strong style="color:var(--accent-blue);">${b.count}</strong> employees</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    
    // Draw SVG charts
    Reports.renderSalaryReportChart('salary-chart-container');
    Reports.renderAttendanceReportChart('attendance-chart-container');

  } else if (user.role === 'manager') {
    // Team Manager Metrics
    const teamProjects = state.projects.filter(p => p.managerId === user.id);
    const projIds = teamProjects.map(p => p.id);
    const teamTasks = state.tasks.filter(t => projIds.includes(t.projectId));
    const completedTasks = teamTasks.filter(t => t.status === 'Completed').length;
    const completionRate = teamTasks.length > 0 ? Math.round((completedTasks / teamTasks.length) * 100) : 0;
    
    // Find team employees (employees assigned to tasks or department manager matches)
    const dept = state.departments.find(d => d.manager === user.username);
    const teamEmployees = state.employees.filter(e => e.department === (dept ? dept.id : 'dept-eng') && e.id !== user.id);

    dashboardCanvas.innerHTML = `
      <div class="metrics-grid">
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Managed Team Members</span>
            <span class="val">${teamEmployees.length}</span>
          </div>
          <div class="icon-wrapper blue-glow">👥</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Active Projects</span>
            <span class="val">${teamProjects.length}</span>
          </div>
          <div class="icon-wrapper purple-glow">📁</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Task Completion Rate</span>
            <span class="val">${completionRate}%</span>
          </div>
          <div class="icon-wrapper green-glow">✅</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Reviews Finalized</span>
            <span class="val">${state.performanceReviews.filter(r => r.managerId === user.id && r.status === 'Finalized').length}</span>
          </div>
          <div class="icon-wrapper orange-glow">📈</div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="glass-card">
          <div class="card-header"><span class="card-title">Performance Rating Spreads</span></div>
          <div id="performance-chart-container" style="height:250px;"></div>
        </div>
        
        <div class="glass-card">
          <div class="card-header"><span class="card-title">Team Work Allocations</span></div>
          <div class="table-wrapper">
            <table class="ems-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Designation</th>
                  <th>Overtime Hours</th>
                  <th>Task Load</th>
                </tr>
              </thead>
              <tbody>
                ${teamEmployees.map(emp => {
                  const stats = Attendance.getEmployeeAttendanceStats(emp.id);
                  const tasksCount = state.tasks.filter(t => t.assigneeId === emp.id && t.status !== 'Completed').length;
                  return `
                    <tr>
                      <td>
                        <div style="display:flex; align-items:center; gap:10px;">
                          <img class="avatar" src="${emp.avatar}" style="width:28px; height:28px;" />
                          <strong>${emp.name}</strong>
                        </div>
                      </td>
                      <td>${emp.designation}</td>
                      <td><span style="color:var(--warning); font-weight:700;">${stats.overtime} hrs</span></td>
                      <td><span class="badge badge-info">${tasksCount} active tasks</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    Reports.renderPerformanceReportChart('performance-chart-container');

  } else {
    // Standard Employee view dashboard
    const stats = Attendance.getEmployeeAttendanceStats(user.id);
    const balances = Leaves.getLeaveBalances(user.id);
    const tasks = state.tasks.filter(t => t.assigneeId === user.id && t.status !== 'Completed');
    
    // Find active check-in details
    const activePunch = Attendance.getTodayAttendanceRecord(user.id);
    const punchInTime = activePunch ? activePunch.checkIn : '--:--';
    const punchOutTime = activePunch && activePunch.checkOut ? activePunch.checkOut : '--:--';

    dashboardCanvas.innerHTML = `
      <div class="metrics-grid">
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Your Pending Tasks</span>
            <span class="val">${tasks.length}</span>
          </div>
          <div class="icon-wrapper purple-glow">📋</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Annual Leave Balance</span>
            <span class="val">${balances.Annual} <span style="font-size:12px;color:var(--text-secondary);">days</span></span>
          </div>
          <div class="icon-wrapper green-glow">🏝️</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Hours Worked (This Month)</span>
            <span class="val">${stats.totalHours} <span style="font-size:12px;color:var(--text-secondary);">hrs</span></span>
          </div>
          <div class="icon-wrapper blue-glow">⏱️</div>
        </div>
        <div class="glass-card metric-card">
          <div class="metric-info">
            <span class="label">Overtime Logged</span>
            <span class="val">${stats.overtime} <span style="font-size:12px;color:var(--text-secondary);">hrs</span></span>
          </div>
          <div class="icon-wrapper orange-glow">⚡</div>
        </div>
      </div>

      <div class="charts-grid">
        <div class="glass-card">
          <div class="card-header"><span class="card-title">Punch Details & Biometric Logs (Today)</span></div>
          <div style="display:flex; justify-content:space-around; align-items:center; height:180px; text-align:center;">
            <div>
              <div style="font-size:12px; color:var(--text-secondary); margin-bottom:8px;">Clocked In</div>
              <div style="font-size:24px; font-weight:700; font-family:var(--font-display); color:var(--accent-blue);">${punchInTime}</div>
            </div>
            <div style="border-left: 1px solid rgba(255,255,255,0.08); height:80px;"></div>
            <div>
              <div style="font-size:12px; color:var(--text-secondary); margin-bottom:8px;">Clocked Out</div>
              <div style="font-size:24px; font-weight:700; font-family:var(--font-display); color:var(--text-muted);">${punchOutTime}</div>
            </div>
            <div style="border-left: 1px solid rgba(255,255,255,0.08); height:80px;"></div>
            <div>
              <div style="font-size:12px; color:var(--text-secondary); margin-bottom:8px;">Attendance Status</div>
              <div><span class="badge ${activePunch ? (activePunch.status === 'On-Time' ? 'badge-success' : 'badge-warning') : 'badge-danger'}">
                ${activePunch ? activePunch.status : 'Absent/Not In'}
              </span></div>
            </div>
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header"><span class="card-title">My Performance Reviews</span></div>
          <div class="table-wrapper">
            <table class="ems-table">
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Manager</th>
                  <th>Rating</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${state.performanceReviews.filter(r => r.employeeId === user.id).map(r => {
                  const mgr = state.employees.find(e => e.id === r.managerId);
                  return `
                    <tr>
                      <td><strong>${r.period}</strong></td>
                      <td>${mgr ? mgr.name : 'Manager'}</td>
                      <td><span class="badge ${Performance.getRatingBadgeClass(r.rating)}">${r.rating} / 5.0</span></td>
                      <td><span class="badge badge-info">${r.status}</span></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }
}

// 2. Employees Tab Render
export function renderEmployeesTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const listContainer = document.getElementById('employees-list-container');
  if (!listContainer) return;

  // Controls based on role (Admin can add new employee)
  const actionButtonHtml = (user.role === 'admin' || user.role === 'hr') ? 
    `<button class="btn btn-primary" id="btn-add-employee-modal">➕ Register New Employee</button>` : '';

  let listHtml = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
      <div style="display:flex; gap:12px;">
        <select class="form-select" id="emp-filter-dept" style="width:160px;">
          <option value="all">All Departments</option>
          ${state.departments.map(d => `<option value="${d.id}">${d.name}</option>`).join('')}
        </select>
        <select class="form-select" id="emp-filter-branch" style="width:160px;">
          <option value="all">All Branches</option>
          ${state.branches.map(b => `<option value="${b.id}">${b.name}</option>`).join('')}
        </select>
      </div>
      ${actionButtonHtml}
    </div>
    <div class="table-wrapper">
      <table class="ems-table" id="employees-table">
        <thead>
          <tr>
            <th>Employee ID</th>
            <th>Name</th>
            <th>Designation</th>
            <th>Role</th>
            <th>Department</th>
            <th>Branch</th>
            <th>Salary</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
  `;

  // Filter logic will be bound in app.js
  const employees = state.employees;
  listHtml += renderEmployeesRows(employees);
  listHtml += `
        </tbody>
      </table>
    </div>
  `;

  listContainer.innerHTML = listHtml;
}

export function renderEmployeesRows(employeesList) {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  return employeesList.map(emp => {
    const dept = state.departments.find(d => d.id === emp.department)?.name || emp.department;
    const branch = state.branches.find(b => b.id === emp.branch)?.name || emp.branch;
    const canPromote = (user.role === 'admin' || user.role === 'manager') && emp.id !== user.id;
    const canRelocate = (user.role === 'admin' || user.role === 'hr') && emp.id !== user.id;

    return `
      <tr>
        <td><strong>${emp.id}</strong></td>
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <img class="avatar" src="${emp.avatar}" style="width:30px; height:30px;" />
            <div style="display:flex; flex-direction:column;">
              <strong>${emp.name}</strong>
              <span style="font-size:11px; color:var(--text-secondary);">${emp.email}</span>
            </div>
          </div>
        </td>
        <td>${emp.designation}</td>
        <td><span class="badge ${emp.role === 'admin' ? 'badge-danger' : emp.role === 'hr' ? 'badge-warning' : emp.role === 'manager' ? 'badge-purple' : 'badge-info'}">${emp.role.toUpperCase()}</span></td>
        <td>${dept}</td>
        <td>${branch}</td>
        <td>${formatCurrency(emp.salary)}</td>
        <td>
          <div style="display:flex; gap:6px;">
            ${canRelocate ? `<button class="btn btn-secondary btn-sm action-relocate" data-id="${emp.id}">Relocate</button>` : ''}
            ${canPromote ? `<button class="btn btn-primary btn-sm action-promote" data-id="${emp.id}">Promote</button>` : ''}
            ${(user.role === 'admin' && emp.id !== user.id) ? `<button class="btn btn-danger btn-sm action-deactivate" data-id="${emp.id}">${emp.status === 'Active' ? 'Deactivate' : 'Activate'}</button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// 3. Attendance Tab Render
export function renderAttendanceTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const container = document.getElementById('attendance-tab-container');
  if (!container) return;

  const activePunch = Attendance.getTodayAttendanceRecord(user.id);
  const checkStatus = Attendance.checkCheckInStatus(user.id);

  let checkBtnHtml = '';
  if (checkStatus === 'out') {
    checkBtnHtml = `<button class="btn btn-primary" id="btn-punch-trigger" style="padding:14px 28px; font-size:15px;">🔒 Biometric Check-In</button>`;
  } else if (checkStatus === 'in') {
    checkBtnHtml = `<button class="btn btn-danger" id="btn-punch-trigger" style="padding:14px 28px; font-size:15px;">🔓 Biometric Check-Out</button>`;
  } else {
    checkBtnHtml = `<button class="btn btn-secondary" disabled style="padding:14px 28px; font-size:15px;">✅ Punch Completed For Today</button>`;
  }

  let attendanceListHtml = '';
  // HR/Admin view all attendance logs, employees view only theirs
  let displayLogs = state.attendance;
  if (user.role !== 'admin' && user.role !== 'hr') {
    displayLogs = state.attendance.filter(r => r.employeeId === user.id);
  }

  container.innerHTML = `
    <div class="glass-card" style="margin-bottom:30px; text-align:center; padding: 40px 24px;">
      <div style="font-size:13px; text-transform:uppercase; color:var(--text-secondary); font-weight:600; margin-bottom:8px;">Continuous Verification Terminal</div>
      <h2 style="font-family:var(--font-display); font-size:32px; font-weight:800; margin-bottom:12px;" id="live-time-ticker">00:00:00</h2>
      <p style="color:var(--text-secondary); margin-bottom:24px; font-size:14px;">Secure connection active. Registered IP: ${activePunch ? activePunch.ip : '192.168.1.XX'}</p>
      ${checkBtnHtml}
    </div>

    <div class="glass-card">
      <div class="card-header"><span class="card-title">${(user.role === 'admin' || user.role === 'hr') ? 'Company Attendance Logs' : 'My Punch Ledger'}</span></div>
      <div class="table-wrapper">
        <table class="ems-table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Name</th>
              <th>Date</th>
              <th>Punch In</th>
              <th>Punch Out</th>
              <th>Total Hours</th>
              <th>Verification IP</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${displayLogs.map(log => {
              const emp = state.employees.find(e => e.id === log.employeeId) || { name: 'Unknown' };
              return `
                <tr>
                  <td><strong>${log.employeeId}</strong></td>
                  <td>${emp.name}</td>
                  <td>${log.date}</td>
                  <td style="color:var(--accent-blue); font-weight:700;">${log.checkIn}</td>
                  <td style="color:var(--text-muted);">${log.checkOut || '--:--'}</td>
                  <td><strong>${log.hours ? log.hours + ' hrs' : '--'}</strong></td>
                  <td><code style="color:var(--accent-teal);">${log.ip}</code></td>
                  <td><span class="badge ${log.status === 'On-Time' ? 'badge-success' : 'badge-warning'}">${log.status}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 4. Leave Request Tab Render
export function renderLeavesTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const container = document.getElementById('leaves-tab-container');
  if (!container) return;

  const balances = Leaves.getLeaveBalances(user.id);

  // Renders balance metrics
  let balanceCardsHtml = `
    <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px;">
      <div class="glass-card" style="padding: 16px; text-align: center;">
        <span style="font-size:12px; color:var(--text-secondary);">Annual Leave Balance</span>
        <div style="font-size:24px; font-weight:700; color:var(--success); margin-top:4px;">${balances.Annual} days</div>
      </div>
      <div class="glass-card" style="padding: 16px; text-align: center;">
        <span style="font-size:12px; color:var(--text-secondary);">Sick Leave Balance</span>
        <div style="font-size:24px; font-weight:700; color:var(--accent-blue); margin-top:4px;">${balances.Sick} days</div>
      </div>
      <div class="glass-card" style="padding: 16px; text-align: center;">
        <span style="font-size:12px; color:var(--text-secondary);">Casual Leave Balance</span>
        <div style="font-size:24px; font-weight:700; color:var(--warning); margin-top:4px;">${balances.Casual} days</div>
      </div>
    </div>
  `;

  // Decision controls for managers/HR
  const isApprover = (user.role === 'admin' || user.role === 'hr' || user.role === 'manager');
  
  let listRequests = state.leaves;
  if (user.role !== 'admin' && user.role !== 'hr' && user.role !== 'manager') {
    listRequests = state.leaves.filter(r => r.employeeId === user.id);
  } else if (user.role === 'manager') {
    // Only show requests for their department employees
    const dept = state.departments.find(d => d.manager === user.username);
    const deptEmpIds = state.employees.filter(e => e.department === (dept ? dept.id : 'dept-eng')).map(e => e.id);
    listRequests = state.leaves.filter(r => deptEmpIds.includes(r.employeeId));
  }

  container.innerHTML = `
    ${balanceCardsHtml}
    
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
      <h3 style="font-family:var(--font-display);">Leave Logs</h3>
      <button class="btn btn-primary" id="btn-request-leave">🏝️ Request Time Off</button>
    </div>

    <div class="glass-card">
      <div class="table-wrapper">
        <table class="ems-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Leave Type</th>
              <th>Date Range</th>
              <th>Requested Days</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Reviewer Note</th>
              ${isApprover ? '<th>Approval Action</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${listRequests.map(r => {
              const emp = state.employees.find(e => e.id === r.employeeId) || { name: 'Unknown' };
              const showActions = isApprover && r.status === 'Pending' && r.employeeId !== user.id;
              
              return `
                <tr>
                  <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <img class="avatar" src="${emp.avatar}" style="width:24px; height:24px;" />
                      <strong>${emp.name}</strong>
                    </div>
                  </td>
                  <td><span class="badge ${r.type === 'Sick' ? 'badge-danger' : r.type === 'Annual' ? 'badge-success' : 'badge-warning'}">${r.type}</span></td>
                  <td>${r.startDate} to ${r.endDate}</td>
                  <td><strong>${r.days} days</strong></td>
                  <td><span style="font-size:13px; color:var(--text-secondary);">${r.reason}</span></td>
                  <td><span class="badge ${r.status === 'Approved' ? 'badge-success' : r.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}">${r.status}</span></td>
                  <td><span style="font-size:12px; color:var(--text-muted); font-style:italic;">${r.comment || r.approvedBy ? (r.comment ? `"${r.comment}"` : `Reviewed by ${r.approvedBy}`) : 'Pending review'}</span></td>
                  ${isApprover ? `
                    <td>
                      ${showActions ? `
                        <div style="display:flex; gap:6px;">
                          <button class="btn btn-primary btn-sm action-approve-leave" data-id="${r.id}">Approve</button>
                          <button class="btn btn-danger btn-sm action-reject-leave" data-id="${r.id}">Reject</button>
                        </div>
                      ` : '<span style="font-size:12px; color:var(--text-muted);">Reviewed</span>'}
                    </td>
                  ` : ''}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 5. Payroll Management Tab Render
export function renderPayrollTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const container = document.getElementById('payroll-tab-container');
  if (!container) return;

  const isPayrollAdmin = (user.role === 'admin' || user.role === 'hr');
  
  let payrollData = state.payrollHistory;
  if (!isPayrollAdmin) {
    payrollData = state.payrollHistory.filter(p => p.employeeId === user.id);
  }

  container.innerHTML = `
    ${isPayrollAdmin ? `
      <div class="glass-card" style="margin-bottom:30px; padding:24px;">
        <div class="card-header"><span class="card-title">Run Monthly Payroll Batch</span></div>
        <form id="payroll-run-form" style="display:flex; gap:16px; align-items:flex-end;">
          <div class="form-group" style="margin-bottom:0; flex-grow:1;">
            <label>Select Pay Period Month</label>
            <select class="form-select" id="payroll-run-month">
              <option value="May 2026">May 2026 (Active Ledger)</option>
              <option value="June 2026">June 2026</option>
            </select>
          </div>
          <button class="btn btn-primary" type="submit" style="white-space:nowrap; padding:12px 24px;">🚀 Process Direct Deposit Batch</button>
        </form>
      </div>
    ` : ''}

    <div class="glass-card">
      <div class="card-header"><span class="card-title">${isPayrollAdmin ? 'Enterprise Payroll Ledger Ledger' : 'My Payslip Records'}</span></div>
      <div class="table-wrapper">
        <table class="ems-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Employee</th>
              <th>Pay Month</th>
              <th>Base salary</th>
              <th>Bonus</th>
              <th>Overtime Pay</th>
              <th>Deductions</th>
              <th>Net Take-Home</th>
              <th>Payment Date</th>
              <th>Status</th>
              <th>Payslip Download</th>
            </tr>
          </thead>
          <tbody>
            ${payrollData.map(p => {
              const emp = state.employees.find(e => e.id === p.employeeId) || { name: 'Unknown' };
              return `
                <tr>
                  <td><strong>${p.id.split('-')[1] || p.id}</strong></td>
                  <td><strong>${emp.name}</strong></td>
                  <td>${p.month}</td>
                  <td>${formatCurrency(p.basePay)}</td>
                  <td><span style="color:var(--success); font-weight:600;">+${formatCurrency(p.bonus)}</span></td>
                  <td><span style="color:var(--warning);">+${formatCurrency(p.overtime)}</span></td>
                  <td style="color:var(--danger);">${formatCurrency(p.deductions)}</td>
                  <td style="color:var(--accent-blue); font-weight:800; font-size:15px;">${formatCurrency(p.netPay)}</td>
                  <td>${p.processedOn}</td>
                  <td><span class="badge badge-success">${p.status}</span></td>
                  <td>
                    <button class="btn btn-secondary btn-sm action-view-payslip" data-id="${p.id}">🖨️ Payslip</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 6. Performance Reviews Tab Render
export function renderPerformanceTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const container = document.getElementById('performance-tab-container');
  if (!container) return;

  const canAssess = (user.role === 'admin' || user.role === 'manager');
  
  let reviewData = state.performanceReviews;
  if (!canAssess) {
    reviewData = state.performanceReviews.filter(r => r.employeeId === user.id);
  }

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
      <h3 style="font-family:var(--font-display);">Performance Evaluations</h3>
      ${canAssess ? `<button class="btn btn-primary" id="btn-create-assessment">➕ Complete Performance Evaluation</button>` : ''}
    </div>

    <div class="glass-card">
      <div class="table-wrapper">
        <table class="ems-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Period</th>
              <th>Quality Score</th>
              <th>Delivery Score</th>
              <th>Teamwork Score</th>
              <th>Star Rating</th>
              <th>Manager Assessment Remarks</th>
              <th>Review Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${reviewData.map(r => {
              const emp = state.employees.find(e => e.id === r.employeeId) || { name: 'Unknown' };
              const isCritical = r.rating < 3.0 && r.status === 'Finalized';
              
              return `
                <tr>
                  <td>
                    <div style="display:flex; align-items:center; gap:8px;">
                      <img class="avatar" src="${emp.avatar}" style="width:24px; height:24px;" />
                      <strong>${emp.name}</strong>
                    </div>
                  </td>
                  <td><strong>${r.period}</strong></td>
                  <td>
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span style="font-size:11px; width:22px; font-weight:700;">${r.kpis.quality}</span>
                      <progress value="${r.kpis.quality}" max="100" style="width:50px; height:4px;"></progress>
                    </div>
                  </td>
                  <td>
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span style="font-size:11px; width:22px; font-weight:700;">${r.kpis.delivery}</span>
                      <progress value="${r.kpis.delivery}" max="100" style="width:50px; height:4px;"></progress>
                    </div>
                  </td>
                  <td>
                    <div style="display:flex; align-items:center; gap:6px;">
                      <span style="font-size:11px; width:22px; font-weight:700;">${r.kpis.teamWork}</span>
                      <progress value="${r.kpis.teamWork}" max="100" style="width:50px; height:4px;"></progress>
                    </div>
                  </td>
                  <td>
                    <span class="badge ${Performance.getRatingBadgeClass(r.rating)}">${r.rating} / 5.0</span>
                    ${isCritical ? `<br/><span class="badge badge-danger" style="margin-top:4px; font-size:9px;">PIP TRIGGERED</span>` : ''}
                  </td>
                  <td>
                    <span style="font-size:12.5px; color:var(--text-secondary); max-width: 250px; display:inline-block; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${r.feedback}">
                      "${r.feedback}"
                    </span>
                  </td>
                  <td>${r.updatedOn}</td>
                  <td><span class="badge badge-success">${r.status}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 7. Projects & Tasks Tab Render (Kanban style board layout)
export function renderProjectsTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const container = document.getElementById('projects-tab-container');
  if (!container) return;

  const isManager = (user.role === 'admin' || user.role === 'manager');

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
      <div style="display:flex; gap:12px; align-items:center;">
        <label style="font-size:13px; font-weight:bold; color:var(--text-secondary);">Select Project</label>
        <select class="form-select" id="kanban-project-filter" style="width:240px;">
          ${state.projects.map(p => `<option value="${p.id}">${p.name} (${p.code})</option>`).join('')}
        </select>
      </div>
      ${isManager ? `
        <div style="display:flex; gap:10px;">
          <button class="btn btn-secondary" id="btn-create-project">📁 Create Project</button>
          <button class="btn btn-primary" id="btn-assign-task">➕ Assign Work Task</button>
        </div>
      ` : ''}
    </div>

    <div class="kanban-board" id="kanban-board-canvas">
      <!-- Kanban Columns are rendered dynamically via helper below -->
    </div>
  `;
  
  // Render Kanban Columns for the first project in list
  if (state.projects.length > 0) {
    renderKanbanColumns(state.projects[0].id);
  }
}

export function renderKanbanColumns(projectId) {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const canvas = document.getElementById('kanban-board-canvas');
  if (!canvas) return;

  const proj = state.projects.find(p => p.id === projectId);
  if (!proj) return;

  const allTasks = state.tasks.filter(t => t.projectId === projectId);
  
  // Columns
  const todoTasks = allTasks.filter(t => t.status === 'To-Do');
  const progressTasks = allTasks.filter(t => t.status === 'In-Progress');
  const completedTasks = allTasks.filter(t => t.status === 'Completed');

  const renderCard = (task) => {
    const assignee = state.employees.find(e => e.id === task.assigneeId) || { name: 'Unassigned' };
    
    // Quick drop options for employee assignments
    const canChangeStatus = (user.role === 'admin' || user.role === 'manager' || user.id === task.assigneeId);
    
    const dropdownSelect = canChangeStatus ? `
      <select class="form-select action-change-task-status" data-id="${task.id}" style="font-size:11px; padding:3px; height:auto; margin-top:10px;">
        <option value="To-Do" ${task.status === 'To-Do' ? 'selected' : ''}>To-Do</option>
        <option value="In-Progress" ${task.status === 'In-Progress' ? 'selected' : ''}>In-Progress</option>
        <option value="Completed" ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
      </select>
    ` : '';

    return `
      <div class="task-card" id="${task.id}">
        <span class="task-priority priority-${task.priority.toLowerCase()}">${task.priority}</span>
        <h4 class="task-title">${task.title}</h4>
        <p class="task-desc">${task.description || 'No description provided.'}</p>
        
        <div style="display:flex; align-items:center; gap:6px; margin-bottom: 8px;">
          <img class="avatar" src="${assignee.avatar}" style="width:20px; height:20px;" />
          <span style="font-size:12px; font-weight:600;">${assignee.name}</span>
        </div>

        <div class="task-footer">
          <span>📅 Due: ${task.deadline}</span>
        </div>
        ${dropdownSelect}
      </div>
    `;
  };

  canvas.innerHTML = `
    <!-- Column 1: To Do -->
    <div class="kanban-col" data-status="To-Do">
      <div class="kanban-col-header">
        <span class="kanban-col-title">📌 To Do</span>
        <span class="task-count">${todoTasks.length}</span>
      </div>
      <div class="tasks-list" id="todo-tasks">
        ${todoTasks.map(renderCard).join('')}
      </div>
    </div>

    <!-- Column 2: In Progress -->
    <div class="kanban-col" data-status="In-Progress">
      <div class="kanban-col-header">
        <span class="kanban-col-title">⚡ In Progress</span>
        <span class="task-count">${progressTasks.length}</span>
      </div>
      <div class="tasks-list" id="progress-tasks">
        ${progressTasks.map(renderCard).join('')}
      </div>
    </div>

    <!-- Column 3: Completed -->
    <div class="kanban-col" data-status="Completed">
      <div class="kanban-col-header">
        <span class="kanban-col-title">✅ Completed</span>
        <span class="task-count">${completedTasks.length}</span>
      </div>
      <div class="tasks-list" id="completed-tasks">
        ${completedTasks.map(renderCard).join('')}
      </div>
    </div>
  `;

  // Bind change handlers
  canvas.querySelectorAll('.action-change-task-status').forEach(select => {
    select.addEventListener('change', (e) => {
      const taskId = select.dataset.id;
      const newStatus = e.target.value;
      const res = Projects.updateTaskStatus(taskId, newStatus);
      if (res.success) {
        showToast(`Task status updated to ${newStatus}.`, 'success');
        renderKanbanColumns(projectId);
      }
    });
  });
}

// 8. Recruitment & Onboarding Tab Render
export function renderRecruitmentTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const container = document.getElementById('recruitment-tab-container');
  if (!container) return;

  const isHR = (user.role === 'admin' || user.role === 'hr');

  container.innerHTML = `
    ${isHR ? `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
        <h3 style="font-family:var(--font-display);">Recruitment Pipelines</h3>
        <button class="btn btn-primary" id="btn-add-job">📁 Create Job Opening</button>
      </div>
    ` : ''}

    <div class="glass-card" style="margin-bottom: 30px;">
      <div class="card-header"><span class="card-title">Job Openings</span></div>
      <div class="table-wrapper">
        <table class="ems-table">
          <thead>
            <tr>
              <th>Job Title</th>
              <th>Department</th>
              <th>Branch Location</th>
              <th>Posted Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.jobPostings.map(j => {
              const dept = state.departments.find(d => d.id === j.department)?.name || j.department;
              const branch = state.branches.find(b => b.id === j.branch)?.name || j.branch;
              return `
                <tr>
                  <td><strong>${j.title}</strong></td>
                  <td>${dept}</td>
                  <td>${branch}</td>
                  <td>${j.postedDate}</td>
                  <td><span class="badge ${j.status === 'Open' ? 'badge-success' : 'badge-warning'}">${j.status}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="glass-card">
      <div class="card-header"><span class="card-title">Candidate Pipeline</span></div>
      <div class="table-wrapper">
        <table class="ems-table">
          <thead>
            <tr>
              <th>Candidate Name</th>
              <th>Applied Position</th>
              <th>Email</th>
              <th>Interview Date</th>
              <th>Stage Status</th>
              ${isHR ? '<th>Actions</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${state.candidates.map(cand => {
              const job = state.jobPostings.find(j => j.id === cand.jobId) || { title: 'Unknown Position' };
              const showOnboard = isHR && cand.status === 'Shortlisted';
              
              return `
                <tr>
                  <td><strong>${cand.name}</strong></td>
                  <td>${job.title}</td>
                  <td><code>${cand.email}</code></td>
                  <td><span style="font-size:12.5px; color:var(--text-secondary);">${cand.interviewScheduled || 'Not scheduled'}</span></td>
                  <td><span class="badge ${cand.status === 'Selected' ? 'badge-success' : cand.status === 'Rejected' ? 'badge-danger' : 'badge-info'}">${cand.status}</span></td>
                  ${isHR ? `
                    <td>
                      <div style="display:flex; gap:6px;">
                        ${cand.status === 'Applied' ? `<button class="btn btn-secondary btn-sm action-schedule-interview" data-id="${cand.id}">Schedule</button>` : ''}
                        ${cand.status === 'Interviewing' ? `<button class="btn btn-primary btn-sm action-select-candidate" data-id="${cand.id}">Select</button>` : ''}
                        ${showOnboard ? `<button class="btn btn-success btn-sm action-onboard-candidate" data-id="${cand.id}">🚀 Onboard</button>` : ''}
                        ${(cand.status !== 'Selected' && cand.status !== 'Rejected') ? `<button class="btn btn-danger btn-sm action-reject-candidate" data-id="${cand.id}">Reject</button>` : ''}
                      </div>
                    </td>
                  ` : ''}
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// 9. Security & Settings Console Tab Render
export function renderSecurityTab() {
  const state = getAppState();
  const user = Auth.getCurrentUser();
  const container = document.getElementById('security-tab-container');
  if (!container) return;

  const isAdmin = (user.role === 'admin');
  
  if (!isAdmin) {
    container.innerHTML = `
      <div class="glass-card" style="text-align:center; padding:50px 24px;">
        <span style="font-size:40px;">🚫</span>
        <h3 style="margin-top:15px; font-family:var(--font-display);">Unauthorized Access</h3>
        <p style="color:var(--text-secondary); margin-top:8px;">You do not have system administrator privilege levels to access the security audit logs console.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="metrics-grid">
      <div class="glass-card" style="padding:20px; text-align:center;">
        <h4 style="font-size:12px; color:var(--text-secondary); text-transform:uppercase;">System Backups</h4>
        <button class="btn btn-primary" id="btn-trigger-backup" style="margin-top:12px; width:100%;">💾 Run Full Backup</button>
      </div>
      <div class="glass-card" style="padding:20px; text-align:center;">
        <h4 style="font-size:12px; color:var(--text-secondary); text-transform:uppercase;">AES-256 Audit</h4>
        <button class="btn btn-secondary" id="btn-trigger-encryption" style="margin-top:12px; width:100%;">🔒 Verify Database Hashes</button>
      </div>
      <div class="glass-card" style="padding:20px; text-align:center;">
        <h4 style="font-size:12px; color:var(--text-secondary); text-transform:uppercase;">Security Simulator</h4>
        <button class="btn btn-danger" id="btn-simulate-threat" style="margin-top:12px; width:100%;">⚠️ Simulate Threat Attack</button>
      </div>
      <div class="glass-card" style="padding:20px; text-align:center;">
        <h4 style="font-size:12px; color:var(--text-secondary); text-transform:uppercase;">Reset Organization</h4>
        <button class="btn btn-danger" id="btn-reset-db" style="margin-top:12px; width:100%; background:var(--text-muted);">🔄 Reset to Seed Data</button>
      </div>
    </div>

    <div class="glass-card">
      <div class="card-header"><span class="card-title">Real-Time Security & System Operations Logs</span></div>
      <div style="background:#05070f; border: 1px solid #1e293b; border-radius: var(--radius-md); padding:16px; font-family: monospace; font-size:12px; max-height:400px; overflow-y:auto; color:#a7f3d0;" id="security-console-terminal">
        ${state.securityLogs.map(log => {
          const color = log.severity === 'Critical' ? '#f87171' : log.severity === 'Warning' ? '#fbbf24' : '#34d399';
          return `
            <div style="margin-bottom:8px; border-bottom:1px solid rgba(255,255,255,0.02); padding-bottom:4px;">
              <span style="color:#64748b;">[${log.timestamp}]</span>
              <span style="color:${color}; font-weight:700;">[${log.type.toUpperCase()}]</span>
              <span style="color:#cbd5e1;">${log.text}</span>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}
