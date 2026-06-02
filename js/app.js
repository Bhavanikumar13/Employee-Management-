/**
 * app.js - App Orchestrator & Event Listener System
 * Manages SPA state shifts, login workflows, biometric punch interval timers, and form hooks.
 */

import { getAppState, saveAppState, resetAppState } from './state.js';
import * as Auth from './auth.js';
import * as Attendance from './attendance.js';
import * as Leaves from './leaves.js';
import * as Payroll from './payroll.js';
import * as Performance from './performance.js';
import * as Projects from './projects.js';
import * as Departments from './departments.js';
import * as Security from './security.js';
import * as UI from './ui.js';

// Currently active navigation tab key
let activeTab = 'dashboard';

// Punch timer tracker reference
let liveClockInterval = null;

// Temporary OTP code holder for Forgot Password workflow
let currentGeneratedOTP = null;
let currentResetEmail = null;

// Initialize app on page load
document.addEventListener('DOMContentLoaded', () => {
  // Check delayed tasks on startup
  Projects.checkForDelayedTasks();
  
  // Set up event listeners for global state changes
  window.addEventListener('state-updated', () => {
    UI.updateProfileWidget();
    UI.renderNotificationsDropdown();
    refreshActiveTab();
  });

  // Check user session
  checkAuthSession();
  
  // Bind global DOM listeners
  setupGlobalBindings();
});

// Switch visible container based on login session status
function checkAuthSession() {
  const user = Auth.getCurrentUser();
  const loginLayout = document.getElementById('login-layout');
  const appLayout = document.getElementById('app-layout');
  const demoBanner = document.getElementById('demo-selector-banner');

  if (user) {
    if (loginLayout) loginLayout.style.display = 'none';
    if (appLayout) appLayout.style.display = 'grid';
    if (demoBanner) demoBanner.style.display = 'flex';
    
    // Initialize Dashboard UI
    UI.updateProfileWidget();
    UI.renderNotificationsDropdown();
    initRoleSidebarFilter(user.role);
    
    // Hash routing or default to dashboard
    const hash = window.location.hash.replace('#', '') || 'dashboard';
    navigateTo(hash);
    
    // Start active clock ticker if already punched in
    initAttendanceTicker(user.id);
  } else {
    if (loginLayout) loginLayout.style.display = 'block';
    if (appLayout) appLayout.style.display = 'none';
    if (demoBanner) demoBanner.style.display = 'none';
    
    clearInterval(liveClockInterval);
  }
}

// Filter visible sidebar links based on active user role
function initRoleSidebarFilter(role) {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  // Toggle visible navigation item links based on role
  const isHRAdmin = (role === 'admin' || role === 'hr');
  const isManager = (role === 'admin' || role === 'manager');
  const isAdmin = (role === 'admin');

  const securityTabLink = sidebar.querySelector('[data-tab="security"]');
  const recruitmentTabLink = sidebar.querySelector('[data-tab="recruitment"]');
  
  if (securityTabLink) {
    securityTabLink.style.display = isAdmin ? 'flex' : 'none';
  }
  if (recruitmentTabLink) {
    recruitmentTabLink.style.display = isHRAdmin ? 'flex' : 'none';
  }
}

// SPA tab transition routing
export function navigateTo(tabKey) {
  activeTab = tabKey;
  window.location.hash = tabKey;

  // Deactivate all tab links, active target
  document.querySelectorAll('.nav-item').forEach(el => {
    if (el.dataset.tab === tabKey) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  // Hide all sections, display active
  document.querySelectorAll('.dashboard-section').forEach(section => {
    if (section.id === `${tabKey}-section`) {
      section.classList.add('active');
    } else {
      section.classList.remove('active');
    }
  });

  // Render tab data details
  refreshActiveTab();
}

function refreshActiveTab() {
  switch (activeTab) {
    case 'dashboard':
      UI.renderDashboardTab();
      break;
    case 'employees':
      UI.renderEmployeesTab();
      break;
    case 'attendance':
      UI.renderAttendanceTab();
      break;
    case 'leaves':
      UI.renderLeavesTab();
      break;
    case 'payroll':
      UI.renderPayrollTab();
      break;
    case 'performance':
      UI.renderPerformanceTab();
      break;
    case 'projects':
      UI.renderProjectsTab();
      break;
    case 'recruitment':
      UI.renderRecruitmentTab();
      break;
    case 'security':
      UI.renderSecurityTab();
      break;
  }
}

// Attendance Live hours ticking updater
function initAttendanceTicker(employeeId) {
  clearInterval(liveClockInterval);
  
  const tick = () => {
    const tickerEl = document.getElementById('live-time-ticker');
    if (!tickerEl) return;

    const record = Attendance.getTodayAttendanceRecord(employeeId);
    if (!record || record.checkOut) {
      // Display current actual clock time
      const now = new Date();
      tickerEl.textContent = now.toLocaleTimeString();
      return;
    }

    // Accumulate time since checkin
    const checkInStr = record.checkIn;
    const parts = checkInStr.split(':').map(Number);
    
    const now = new Date();
    const checkInDate = new Date();
    checkInDate.setHours(parts[0], parts[1], 0, 0);

    let diffMs = now - checkInDate;
    if (diffMs < 0) diffMs += 24 * 60 * 60 * 1000; // handle midnight

    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const diffSecs = Math.floor((diffMs % (1000 * 60)) / 1000);

    tickerEl.textContent = `${String(diffHrs).padStart(2, '0')}:${String(diffMins).padStart(2, '0')}:${String(diffSecs).padStart(2, '0')}`;
  };

  liveClockInterval = setInterval(tick, 1000);
  tick(); // instant run
}

// Binding static element clicks and event listeners
function setupGlobalBindings() {
  
  // 1. Sidebar Nav click selectors
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = item.dataset.tab;
      if (tab) navigateTo(tab);
    });
  });

  // 2. Demo Selector banner switcher
  const demoRoleSelect = document.getElementById('demo-role-select');
  if (demoRoleSelect) {
    demoRoleSelect.addEventListener('change', (e) => {
      const selectedRole = e.target.value;
      if (selectedRole) {
        const res = Auth.switchRole(selectedRole);
        if (res.success) {
          UI.showToast(`Switched user role to: ${res.user.name} (${res.user.role.toUpperCase()})`, 'success');
          checkAuthSession();
        }
      }
    });
  }

  // 3. User Dropdowns (Notifications & Profile logouts)
  const notifBtn = document.getElementById('notif-bell-btn');
  const notifDropdown = document.getElementById('notifications-dropdown');
  if (notifBtn && notifDropdown) {
    notifBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('active');
    });
  }

  document.addEventListener('click', () => {
    if (notifDropdown) notifDropdown.classList.remove('active');
  });

  const btnLogout = document.getElementById('btn-logout');
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      Auth.logout();
      UI.showToast('Successfully signed out.', 'success');
      checkAuthSession();
    });
  }

  // 4. Authentication Login Form Action
  const loginForm = document.getElementById('form-login');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const userVal = document.getElementById('login-username').value;
      const passVal = document.getElementById('login-password').value;

      const res = Auth.login(userVal, passVal);
      if (res.success) {
        UI.showToast(`Welcome back, ${res.user.name}!`, 'success');
        
        // Sync selected dropdown role selection UI
        if (demoRoleSelect) demoRoleSelect.value = res.user.role;
        
        checkAuthSession();
      } else {
        UI.showToast(res.message, 'danger');
      }
    });
  }

  // Password Recovery toggle panel links
  const linkForgot = document.getElementById('link-forgot-password');
  const linkBackLogin = document.getElementById('link-back-login');
  const loginFormBlock = document.getElementById('login-form-block');
  const forgotFormBlock = document.getElementById('forgot-form-block');

  if (linkForgot && loginFormBlock && forgotFormBlock) {
    linkForgot.addEventListener('click', (e) => {
      e.preventDefault();
      loginFormBlock.style.display = 'none';
      forgotFormBlock.style.display = 'block';
    });
  }

  if (linkBackLogin && loginFormBlock && forgotFormBlock) {
    linkBackLogin.addEventListener('click', (e) => {
      e.preventDefault();
      loginFormBlock.style.display = 'block';
      forgotFormBlock.style.display = 'none';
    });
  }

  // Submit Password reset OTP generation
  const forgotForm = document.getElementById('form-forgot-password');
  if (forgotForm) {
    forgotForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('forgot-email').value;
      const res = Auth.requestPasswordReset(email);
      
      if (res.success) {
        currentGeneratedOTP = res.otp;
        currentResetEmail = email;
        
        UI.showToast(`OTP Code sent! ${res.message}`, 'success');
        
        // Swap to OTP verification fields
        document.getElementById('forgot-email-step').style.display = 'none';
        document.getElementById('forgot-otp-step').style.display = 'block';
      } else {
        UI.showToast(res.message, 'danger');
      }
    });
  }

  // Complete OTP Reset Code verification
  const otpForm = document.getElementById('form-verify-otp');
  if (otpForm) {
    otpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const otpCode = document.getElementById('reset-otp').value;
      const newPass = document.getElementById('reset-new-password').value;

      const res = Auth.verifyAndResetPassword(currentResetEmail, otpCode, currentGeneratedOTP, newPass);
      if (res.success) {
        UI.showToast(res.message, 'success');
        // Reset blocks
        document.getElementById('forgot-email-step').style.display = 'block';
        document.getElementById('forgot-otp-step').style.display = 'none';
        
        forgotFormBlock.style.display = 'none';
        loginFormBlock.style.display = 'block';
        
        currentGeneratedOTP = null;
        currentResetEmail = null;
      } else {
        UI.showToast(res.message, 'danger');
      }
    });
  }

  // 5. Dynamic Delegated Actions (for elements generated on the fly)
  document.addEventListener('click', (e) => {
    const target = e.target;

    // Relocate Employee Modal
    if (target.classList.contains('action-relocate')) {
      const id = target.dataset.id;
      const state = getAppState();
      const emp = state.employees.find(x => x.id === id);
      if (emp) {
        document.getElementById('relocate-emp-id').value = emp.id;
        document.getElementById('relocate-emp-name').textContent = emp.name;
        document.getElementById('relocate-dept').value = emp.department;
        document.getElementById('relocate-branch').value = emp.branch;
        UI.openModal('relocate-employee-modal');
      }
    }

    // Promote Employee Modal
    if (target.classList.contains('action-promote')) {
      const id = target.dataset.id;
      const state = getAppState();
      const emp = state.employees.find(x => x.id === id);
      if (emp) {
        document.getElementById('promote-emp-id').value = emp.id;
        document.getElementById('promote-emp-name').textContent = emp.name;
        document.getElementById('promote-current-title').textContent = emp.designation;
        document.getElementById('promote-current-salary').textContent = formatCurrency(emp.salary);
        document.getElementById('promote-new-role').value = emp.role;
        document.getElementById('promote-new-title').value = emp.designation;
        document.getElementById('promote-new-salary').value = emp.salary;
        UI.openModal('promote-employee-modal');
      }
    }

    // Toggle active status (deactivate)
    if (target.classList.contains('action-deactivate')) {
      const id = target.dataset.id;
      const state = getAppState();
      const idx = state.employees.findIndex(x => x.id === id);
      if (idx !== -1) {
        const emp = state.employees[idx];
        
        // Trigger Exit interview simulator if we are resigning/deactivating active employee
        if (emp.status === 'Active') {
          document.getElementById('exit-emp-id').value = emp.id;
          document.getElementById('exit-emp-name').textContent = emp.name;
          UI.openModal('exit-interview-modal');
        } else {
          // Re-activate
          emp.status = 'Active';
          saveAppState(state);
          UI.showToast(`Employee ${emp.name} activated successfully.`, 'success');
        }
      }
    }

    // Leave Approval flow comments
    if (target.classList.contains('action-approve-leave')) {
      const id = target.dataset.id;
      const user = Auth.getCurrentUser();
      const res = Leaves.updateLeaveStatus(id, 'Approved', user.username, 'Request approved by Manager');
      if (res.success) {
        UI.showToast('Leave request approved.', 'success');
      } else {
        UI.showToast(res.message, 'danger');
      }
    }

    if (target.classList.contains('action-reject-leave')) {
      const id = target.dataset.id;
      const user = Auth.getCurrentUser();
      const comment = prompt('Please enter a rejection comment:') || 'Rejection placeholder comment';
      const res = Leaves.updateLeaveStatus(id, 'Rejected', user.username, comment);
      if (res.success) {
        UI.showToast('Leave request rejected.', 'warning');
      } else {
        UI.showToast(res.message, 'danger');
      }
    }

    // Payslip preview printable modal
    if (target.classList.contains('action-view-payslip')) {
      const id = target.dataset.id;
      const state = getAppState();
      const record = state.payrollHistory.find(p => p.id === id);
      if (record) {
        const emp = state.employees.find(e => e.id === record.employeeId);
        if (emp) {
          const payslipHtml = Payroll.generatePayslipHTML(record, emp);
          
          // Open formatted print frame simulator
          const printWindow = window.open('', '_blank', 'width=850,height=700');
          printWindow.document.write(payslipHtml);
          printWindow.document.close();
          
          // Log verification
          state.securityLogs.unshift({
            id: `sec-${Date.now()}`,
            type: 'Settings',
            text: `Payslip advice file exported for employee ${emp.name} (${record.month}).`,
            timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
            severity: 'Info'
          });
          saveAppState(state);
        }
      }
    }

    // Candidate Recruitment Scheduling
    if (target.classList.contains('action-schedule-interview')) {
      const id = target.dataset.id;
      const state = getAppState();
      const cand = state.candidates.find(c => c.id === id);
      if (cand) {
        const dateStr = prompt("Enter interview date/time (e.g. 2026-05-30 02:00 PM):", "2026-05-30 02:00 PM");
        if (dateStr) {
          cand.interviewScheduled = dateStr;
          cand.status = 'Interviewing';
          
          state.notifications.unshift({
            id: `not-${Date.now()}`,
            type: 'Task',
            text: `Interview scheduled with candidate ${cand.name} on ${dateStr}.`,
            date: new Date().toISOString().slice(0, 10),
            read: false
          });
          
          saveAppState(state);
          UI.showToast('Interview session scheduled.', 'success');
        }
      }
    }

    // Candidate Select (make status selection/shortlisted)
    if (target.classList.contains('action-select-candidate')) {
      const id = target.dataset.id;
      const state = getAppState();
      const cand = state.candidates.find(c => c.id === id);
      if (cand) {
        cand.status = 'Shortlisted';
        
        state.notifications.unshift({
          id: `not-${Date.now()}`,
          type: 'Recruitment',
          text: `Offer Letter Generated for selected candidate ${cand.name}. Pending Onboarding check.`,
          date: new Date().toISOString().slice(0, 10),
          read: false
        });
        
        saveAppState(state);
        UI.showToast('Candidate selected! Ready for Onboarding workflow.', 'success');
      }
    }

    // Candidate Onboarding trigger
    if (target.classList.contains('action-onboard-candidate')) {
      const id = target.dataset.id;
      const state = getAppState();
      const cand = state.candidates.find(c => c.id === id);
      if (cand) {
        document.getElementById('onboard-cand-id').value = cand.id;
        document.getElementById('onboard-cand-name').textContent = cand.name;
        document.getElementById('onboard-cand-email').textContent = cand.email;
        
        // Find matching job details
        const job = state.jobPostings.find(j => j.id === cand.jobId) || { title: 'Engineer', department: 'dept-eng', branch: 'br-01' };
        document.getElementById('onboard-title').value = job.title;
        document.getElementById('onboard-dept').value = job.department;
        document.getElementById('onboard-branch').value = job.branch;
        
        UI.openModal('onboard-candidate-modal');
      }
    }
  });

  // 6. Form submissions and Modal toggle clicks

  // Switch filter on Employees table
  document.addEventListener('change', (e) => {
    if (e.target.id === 'emp-filter-dept' || e.target.id === 'emp-filter-branch') {
      const deptVal = document.getElementById('emp-filter-dept').value;
      const branchVal = document.getElementById('emp-filter-branch').value;
      const state = getAppState();
      
      const filtered = state.employees.filter(emp => {
        const matchesDept = (deptVal === 'all' || emp.department === deptVal);
        const matchesBranch = (branchVal === 'all' || emp.branch === branchVal);
        return matchesDept && matchesBranch;
      });

      const tbody = document.querySelector('#employees-table tbody');
      if (tbody) {
        tbody.innerHTML = UI.renderEmployeesRows(filtered);
      }
    }

    // Kanban Project selection filter
    if (e.target.id === 'kanban-project-filter') {
      UI.renderKanbanColumns(e.target.value);
    }
  });

  // Modal Closes
  document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const modal = e.target.closest('.modal-overlay');
      if (modal) modal.classList.remove('active');
    });
  });

  // Registration new employee Modal Toggle
  document.addEventListener('click', (e) => {
    if (e.target.id === 'btn-add-employee-modal') {
      UI.openModal('add-employee-modal');
    }
    if (e.target.id === 'btn-request-leave') {
      UI.openModal('request-leave-modal');
    }
    if (e.target.id === 'btn-create-assessment') {
      UI.openModal('create-assessment-modal');
    }
    if (e.target.id === 'btn-create-project') {
      UI.openModal('create-project-modal');
    }
    if (e.target.id === 'btn-assign-task') {
      // Pre-fill projects select
      const state = getAppState();
      const sel = document.getElementById('task-project-id');
      if (sel) {
        sel.innerHTML = state.projects.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
      }
      
      const empSel = document.getElementById('task-assignee-id');
      if (empSel) {
        empSel.innerHTML = state.employees.map(e => `<option value="${e.id}">${e.name}</option>`).join('');
      }

      UI.openModal('assign-task-modal');
    }
    if (e.target.id === 'btn-add-job') {
      UI.openModal('add-job-modal');
    }
  });

  // Form: Register New Employee
  const addEmpForm = document.getElementById('form-add-employee');
  if (addEmpForm) {
    addEmpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const state = getAppState();
      
      const name = document.getElementById('emp-name').value;
      const email = document.getElementById('emp-email').value;
      const dept = document.getElementById('emp-dept').value;
      const branch = document.getElementById('emp-branch').value;
      const role = document.getElementById('emp-role').value;
      const salary = parseFloat(document.getElementById('emp-salary').value) || 50000;
      const title = document.getElementById('emp-title').value;

      // Duplicate Check
      if (state.employees.some(emp => emp.email.toLowerCase() === email.toLowerCase().trim())) {
        UI.showToast('Employee with this email already registered.', 'danger');
        return;
      }

      const idNum = state.employees.length + 1;
      const empId = `EMP-${String(idNum).padStart(3, '0')}`;
      const username = email.split('@')[0];

      const newEmp = {
        id: empId,
        username,
        name,
        email,
        password: 'password', // default password
        role,
        designation: title,
        department: dept,
        branch,
        salary,
        joiningDate: new Date().toISOString().slice(0, 10),
        status: 'Active',
        phone: '+1 (555) 999-9999',
        emergencyContact: 'Family (+1 (555) 888-8888)',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop&crop=face'
      };

      state.employees.push(newEmp);

      state.securityLogs.unshift({
        id: `sec-${Date.now()}`,
        type: 'Login',
        text: `New employee registered: ${name} (${empId}). Credentials emailed to user.`,
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        severity: 'Info'
      });

      state.notifications.unshift({
        id: `not-${Date.now()}`,
        type: 'Announcement',
        text: `Welcome aboard! ${name} joined as our new ${title}.`,
        date: newEmp.joiningDate,
        read: false
      });

      saveAppState(state);
      UI.showToast(`Account created for ${name} (${empId})!`, 'success');
      UI.closeModal('add-employee-modal');
      addEmpForm.reset();
    });
  }

  // Form: Submit Time Off Request
  const leaveForm = document.getElementById('form-request-leave');
  if (leaveForm) {
    leaveForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = Auth.getCurrentUser();
      
      const type = document.getElementById('leave-type').value;
      const start = document.getElementById('leave-start').value;
      const end = document.getElementById('leave-end').value;
      const reason = document.getElementById('leave-reason').value;

      const res = Leaves.submitLeaveRequest(user.id, type, start, end, reason);
      if (res.success) {
        UI.showToast('Leave request submitted successfully.', 'success');
        UI.closeModal('request-leave-modal');
        leaveForm.reset();
      } else {
        UI.showToast(res.message, 'danger');
      }
    });
  }

  // Form: Relocate Employee
  const relocateForm = document.getElementById('form-relocate-employee');
  if (relocateForm) {
    relocateForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const empId = document.getElementById('relocate-emp-id').value;
      const deptId = document.getElementById('relocate-dept').value;
      const branchId = document.getElementById('relocate-branch').value;

      const res = Departments.relocateEmployee(empId, deptId, branchId);
      if (res.success) {
        UI.showToast('Employee relocated successfully.', 'success');
        UI.closeModal('relocate-employee-modal');
      } else {
        UI.showToast(res.message, 'danger');
      }
    });
  }

  // Form: Promote Employee
  const promoteForm = document.getElementById('form-promote-employee');
  if (promoteForm) {
    promoteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const state = getAppState();
      const user = Auth.getCurrentUser();
      
      const empId = document.getElementById('promote-emp-id').value;
      const newRole = document.getElementById('promote-new-role').value;
      const newTitle = document.getElementById('promote-new-title').value;
      const newSal = parseFloat(document.getElementById('promote-new-salary').value);

      const emp = state.employees.find(x => x.id === empId);
      if (emp) {
        const oldTitle = emp.designation;
        const oldSal = emp.salary;
        
        emp.role = newRole;
        emp.designation = newTitle;
        emp.salary = newSal;
        
        // Log recommendation approve
        state.promotions.push({
          id: `prm-${Date.now()}`,
          employeeId: empId,
          proposedRole: newTitle,
          proposedSalary: newSal,
          recommendedBy: user.id,
          status: 'Approved',
          requestedOn: new Date().toISOString().slice(0, 10)
        });

        state.notifications.unshift({
          id: `not-${Date.now()}`,
          type: 'Announcement',
          text: `Promotion Alert: ${emp.name} promoted to ${newTitle}! Salary revised to ${formatCurrency(newSal)}.`,
          date: new Date().toISOString().slice(0, 10),
          read: false
        });

        state.securityLogs.unshift({
          id: `sec-${Date.now()}`,
          type: 'Settings',
          text: `Promoted employee ${emp.name} (${empId}) from ${oldTitle} ($${oldSal}) to ${newTitle} ($${newSal}).`,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
          severity: 'Info'
        });

        saveAppState(state);
        UI.showToast(`Employee ${emp.name} promoted successfully!`, 'success');
        UI.closeModal('promote-employee-modal');
      }
    });
  }

  // Form: Exit Interview Finalization
  const exitForm = document.getElementById('form-exit-interview');
  if (exitForm) {
    exitForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const state = getAppState();
      
      const empId = document.getElementById('exit-emp-id').value;
      const note = document.getElementById('exit-notes').value;

      const idx = state.employees.findIndex(x => x.id === empId);
      if (idx !== -1) {
        const emp = state.employees[idx];
        emp.status = 'Deactivated';
        
        state.securityLogs.unshift({
          id: `sec-${Date.now()}`,
          type: 'Settings',
          text: `Exit process completed for ${emp.name}. Exit notes archived: "${note}". Account credentials terminated.`,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
          severity: 'Warning'
        });

        state.notifications.unshift({
          id: `not-${Date.now()}`,
          type: 'Announcement',
          text: `Departures: Exit settlement complete for ${emp.name}. We wish them the best.`,
          date: new Date().toISOString().slice(0, 10),
          read: false
        });

        saveAppState(state);
        UI.showToast(`Exit interview completed. ${emp.name} deactivated.`, 'warning');
        UI.closeModal('exit-interview-modal');
      }
    });
  }

  // Form: Run Payroll direct deposit batch
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'payroll-run-form') {
      e.preventDefault();
      const month = document.getElementById('payroll-run-month').value;
      const res = Payroll.executeMonthlyPayroll(month);
      
      if (res.success) {
        UI.showToast(`Payroll ledger complete. ${res.count} deposits scheduled.`, 'success');
      } else {
        UI.showToast(res.message, 'danger');
      }
    }
  });

  // Form: Performance Rating assessment
  const perfForm = document.getElementById('form-create-assessment');
  if (perfForm) {
    perfForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = Auth.getCurrentUser();
      
      const empId = document.getElementById('perf-emp-id').value;
      const period = document.getElementById('perf-period').value;
      const qual = parseInt(document.getElementById('perf-quality').value) || 0;
      const del = parseInt(document.getElementById('perf-delivery').value) || 0;
      const team = parseInt(document.getElementById('perf-teamwork').value) || 0;
      const note = document.getElementById('perf-feedback').value;

      const res = Performance.savePerformanceReview(empId, user.id, period, { quality: qual, delivery: del, teamWork: team }, note);
      if (res.success) {
        UI.showToast('Performance review completed.', 'success');
        UI.closeModal('create-assessment-modal');
        perfForm.reset();
      }
    });
  }

  // Form: Create Project
  const projForm = document.getElementById('form-create-project');
  if (projForm) {
    projForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = Auth.getCurrentUser();
      
      const name = document.getElementById('proj-name').value;
      const code = document.getElementById('proj-code').value;
      const desc = document.getElementById('proj-desc').value;
      const budget = parseFloat(document.getElementById('proj-budget').value) || 0;
      const dl = document.getElementById('proj-deadline').value;

      const res = Projects.createProject(name, code, desc, budget, dl, user.id);
      if (res.success) {
        UI.showToast(`Project ${name} created.`, 'success');
        UI.closeModal('create-project-modal');
        projForm.reset();
      }
    });
  }

  // Form: Assign task
  const taskForm = document.getElementById('form-assign-task');
  if (taskForm) {
    taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const projId = document.getElementById('task-project-id').value;
      const title = document.getElementById('task-title').value;
      const assigneeId = document.getElementById('task-assignee-id').value;
      const prio = document.getElementById('task-priority').value;
      const dl = document.getElementById('task-deadline').value;
      const desc = document.getElementById('task-desc').value;

      const res = Projects.assignTask(projId, title, assigneeId, prio, dl, desc);
      if (res.success) {
        UI.showToast(`Task assigned to developer.`, 'success');
        UI.closeModal('assign-task-modal');
        
        // Redraw column filters
        const activeProjFilter = document.getElementById('kanban-project-filter');
        if (activeProjFilter) {
          UI.renderKanbanColumns(activeProjFilter.value);
        }
        
        taskForm.reset();
      }
    });
  }

  // Form: Create Job Openings
  const jobForm = document.getElementById('form-add-job');
  if (jobForm) {
    jobForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const state = getAppState();
      
      const title = document.getElementById('job-title').value;
      const dept = document.getElementById('job-dept').value;
      const branch = document.getElementById('job-branch').value;
      const desc = document.getElementById('job-desc').value;

      const newJob = {
        id: `job-${Date.now()}`,
        title,
        department: dept,
        branch,
        description: desc,
        status: 'Open',
        postedDate: new Date().toISOString().slice(0, 10)
      };

      state.jobPostings.unshift(newJob);

      state.notifications.unshift({
        id: `not-${Date.now()}`,
        type: 'Recruitment',
        text: `New job opening posted for "${title}". Applications open.`,
        date: newJob.postedDate,
        read: false
      });

      saveAppState(state);
      UI.showToast('Job listing published successfully.', 'success');
      UI.closeModal('add-job-modal');
      jobForm.reset();
    });
  }

  // Form: Onboard Shortlisted Candidate
  const onboardForm = document.getElementById('form-onboard-candidate');
  if (onboardForm) {
    onboardForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const state = getAppState();
      
      const candId = document.getElementById('onboard-cand-id').value;
      const title = document.getElementById('onboard-title').value;
      const dept = document.getElementById('onboard-dept').value;
      const branch = document.getElementById('onboard-branch').value;
      const salary = parseFloat(document.getElementById('onboard-salary').value) || 45000;
      
      const cand = state.candidates.find(c => c.id === candId);
      if (cand) {
        cand.status = 'Selected'; // Complete onboarding candidate details

        const idNum = state.employees.length + 1;
        const empId = `EMP-${String(idNum).padStart(3, '0')}`;
        const username = cand.email.split('@')[0];

        // Register employee record
        const newEmp = {
          id: empId,
          username,
          name: cand.name,
          email: cand.email,
          password: 'password',
          role: 'employee',
          designation: title,
          department: dept,
          branch,
          salary,
          joiningDate: new Date().toISOString().slice(0, 10),
          status: 'Active',
          phone: '+1 (555) 777-7777',
          emergencyContact: 'Family (+1 (555) 777-8888)',
          avatar: 'https://images.unsplash.com/photo-1527983359383-4758693f760c?w=150&h=150&fit=crop&crop=face'
        };

        state.employees.push(newEmp);

        state.notifications.unshift({
          id: `not-${Date.now()}`,
          type: 'Announcement',
          text: `Onboarding Complete: ${cand.name} is now officially registered as a ${title}.`,
          date: newEmp.joiningDate,
          read: false
        });

        state.securityLogs.unshift({
          id: `sec-${Date.now()}`,
          type: 'Login',
          text: `Candidate Onboarded successfully. Registered employee profile: ${empId}.`,
          timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
          severity: 'Info'
        });

        saveAppState(state);
        UI.showToast(`Onboarding finished. Created profile: ${empId}`, 'success');
        UI.closeModal('onboard-candidate-modal');
      }
    });
  }

  // 7. Biometric Scanner Animation simulator punch triggers
  document.addEventListener('click', (e) => {
    if (e.target.id === 'btn-punch-trigger') {
      // Trigger Biometric Verification scanner UI
      const user = Auth.getCurrentUser();
      const checkStatus = Attendance.checkCheckInStatus(user.id);
      
      const modalTitle = document.getElementById('biometric-modal-action-title');
      if (modalTitle) {
        modalTitle.textContent = checkStatus === 'out' ? 'Continuous Verification: Check-In Scan' : 'Continuous Verification: Check-Out Scan';
      }

      // Reset Scanner ring states
      const ring = document.getElementById('biometric-scanner-ring');
      if (ring) {
        ring.className = 'biometric-scanner-ring';
      }

      UI.openModal('biometric-verification-modal');
    }

    // Trigger fingerprint scan simulation animation
    if (e.target.closest('#biometric-scanner-ring')) {
      const ring = document.getElementById('biometric-scanner-ring');
      if (ring && !ring.classList.contains('scanning')) {
        ring.classList.add('scanning');
        
        // Simulating fingerprint verification reading
        setTimeout(() => {
          const user = Auth.getCurrentUser();
          const checkStatus = Attendance.checkCheckInStatus(user.id);
          let res = null;

          if (checkStatus === 'out') {
            res = Attendance.performCheckIn(user.id);
          } else {
            res = Attendance.performCheckOut(user.id);
          }

          ring.classList.remove('scanning');
          UI.closeModal('biometric-verification-modal');

          if (res.success) {
            UI.showToast(checkStatus === 'out' ? 'Check-in biometric scan match: On-Time punch verified!' : 'Check-out punch logged successfully.', 'success');
            initAttendanceTicker(user.id);
          } else {
            UI.showToast(res.message, 'danger');
          }
        }, 2200);
      }
    }
  });

  // 8. Admin Security Operations Console Actions
  document.addEventListener('click', (e) => {
    if (e.target.id === 'btn-trigger-backup') {
      const res = Security.runSystemBackup();
      if (res.success) {
        UI.showToast(`System state exported: ${res.fileName}`, 'success');
      } else {
        UI.showToast(res.message, 'danger');
      }
    }

    if (e.target.id === 'btn-trigger-encryption') {
      const res = Security.runEncryptionAudit();
      if (res.success) {
        UI.showToast(`AES-256 integrity check pass: ${res.hash.slice(0, 16)}...`, 'success');
      }
    }

    if (e.target.id === 'btn-simulate-threat') {
      const res = Security.triggerThreatAuditTest();
      if (res.success) {
        UI.showToast(`Threat simulator trigger warning: Check notification bell log!`, 'warning');
      }
    }

    if (e.target.id === 'btn-reset-db') {
      if (confirm("Are you sure you want to reset all records to default seed values? This deletes custom additions.")) {
        resetAppState();
        UI.showToast("Database seeded successfully.", "success");
        checkAuthSession();
      }
    }
  });
}
