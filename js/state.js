/**
 * state.js - Central State Management & Seed Database
 * Handles initialization of enterprise data and provides CRUD hooks with LocalStorage persistence.
 */

const DEFAULT_STATE = {
  currentUser: null,
  branches: [
    { id: 'br-01', name: 'New York (HQ)', code: 'NY-01', address: '100 Broadway, NY', manager: 'manager' },
    { id: 'br-02', name: 'San Francisco', code: 'SF-02', address: '500 Howard St, SF', manager: 'Sarah Connor' },
    { id: 'br-03', name: 'London', code: 'LD-03', address: '12 Pall Mall, London', manager: 'Alastair Cook' },
    { id: 'br-04', name: 'Tokyo', code: 'TY-04', address: 'Shibuya 2-Chome, Tokyo', manager: 'Kenji Sato' }
  ],
  departments: [
    { id: 'dept-eng', name: 'Engineering', code: 'ENG', manager: 'manager', budget: 1500000 },
    { id: 'dept-hr', name: 'Human Resources', code: 'HR', manager: 'hr', budget: 450000 },
    { id: 'dept-sales', name: 'Sales & Marketing', code: 'MKT', manager: 'Marcus Aurelius', budget: 800000 },
    { id: 'dept-design', name: 'Product Design', code: 'DSN', manager: 'Elena Rostova', budget: 350000 },
    { id: 'dept-finance', name: 'Finance & Accounts', code: 'FIN', manager: 'Christian Bale', budget: 600000 }
  ],
  employees: [
    {
      id: 'EMP-001',
      username: 'admin',
      name: 'Alexander Pierce',
      email: 'admin@company.com',
      password: 'password', // Plaintext for demo, in production we use hashes
      role: 'admin',
      designation: 'Chief Information Officer (CIO)',
      department: 'dept-eng',
      branch: 'br-01',
      salary: 185000,
      joiningDate: '2022-01-15',
      status: 'Active',
      phone: '+1 (555) 123-4567',
      emergencyContact: 'Jane Pierce (+1 (555) 123-4568)',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face'
    },
    {
      id: 'EMP-002',
      username: 'hr',
      name: 'Sarah Jenkins',
      email: 'hr@company.com',
      password: 'password',
      role: 'hr',
      designation: 'VP of Human Resources',
      department: 'dept-hr',
      branch: 'br-01',
      salary: 115000,
      joiningDate: '2022-03-01',
      status: 'Active',
      phone: '+1 (555) 234-5678',
      emergencyContact: 'Robert Jenkins (+1 (555) 234-5679)',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face'
    },
    {
      id: 'EMP-003',
      username: 'manager',
      name: 'Marcus Vance',
      email: 'manager@company.com',
      password: 'password',
      role: 'manager',
      designation: 'Engineering Manager',
      department: 'dept-eng',
      branch: 'br-01',
      salary: 140000,
      joiningDate: '2022-06-15',
      status: 'Active',
      phone: '+1 (555) 345-6789',
      emergencyContact: 'Clara Vance (+1 (555) 345-6780)',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&h=150&fit=crop&crop=face'
    },
    {
      id: 'EMP-004',
      username: 'employee',
      name: 'David Miller',
      email: 'employee@company.com',
      password: 'password',
      role: 'employee',
      designation: 'Senior Frontend Engineer',
      department: 'dept-eng',
      branch: 'br-01',
      salary: 95000,
      joiningDate: '2023-02-10',
      status: 'Active',
      phone: '+1 (555) 456-7890',
      emergencyContact: 'Linda Miller (+1 (555) 456-7891)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face'
    },
    {
      id: 'EMP-005',
      username: 'jdoe',
      name: 'Jane Doe',
      email: 'jane.doe@company.com',
      password: 'password',
      role: 'employee',
      designation: 'HR Coordinator',
      department: 'dept-hr',
      branch: 'br-01',
      salary: 68000,
      joiningDate: '2023-08-22',
      status: 'Active',
      phone: '+1 (555) 567-8901',
      emergencyContact: 'John Doe (+1 (555) 567-8902)',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face'
    },
    {
      id: 'EMP-006',
      username: 'emily_w',
      name: 'Emily Watson',
      email: 'emily@company.com',
      password: 'password',
      role: 'employee',
      designation: 'Lead UI/UX Designer',
      department: 'dept-design',
      branch: 'br-02',
      salary: 105000,
      joiningDate: '2022-10-11',
      status: 'Active',
      phone: '+1 (555) 678-9012',
      emergencyContact: 'James Watson (+1 (555) 678-9013)',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&h=150&fit=crop&crop=face'
    },
    {
      id: 'EMP-007',
      username: 'kenji',
      name: 'Kenji Sato',
      email: 'kenji.sato@company.com',
      password: 'password',
      role: 'manager',
      designation: 'Tokyo Branch Director',
      department: 'dept-sales',
      branch: 'br-04',
      salary: 135000,
      joiningDate: '2021-04-18',
      status: 'Active',
      phone: '+81 90-1234-5678',
      emergencyContact: 'Yuki Sato (+81 90-1234-5679)',
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&crop=face'
    }
  ],
  attendance: [
    // Seeding some past attendance
    { id: 'att-1', employeeId: 'EMP-004', date: '2026-05-22', checkIn: '08:55', checkOut: '17:05', hours: 8.16, status: 'On-Time', ip: '192.168.1.45' },
    { id: 'att-2', employeeId: 'EMP-004', date: '2026-05-23', checkIn: '09:15', checkOut: '18:00', hours: 8.75, status: 'Late', ip: '192.168.1.45' },
    { id: 'att-3', employeeId: 'EMP-003', date: '2026-05-24', checkIn: '08:45', checkOut: '17:30', hours: 8.75, status: 'On-Time', ip: '192.168.1.12' },
    { id: 'att-4', employeeId: 'EMP-005', date: '2026-05-24', checkIn: '09:02', checkOut: '17:00', hours: 7.96, status: 'On-Time', ip: '192.168.1.88' },
    { id: 'att-5', employeeId: 'EMP-006', date: '2026-05-24', checkIn: '10:05', checkOut: '18:15', hours: 8.16, status: 'Late', ip: '192.168.2.14' }
  ],
  leaves: [
    { id: 'lv-1', employeeId: 'EMP-004', type: 'Annual', startDate: '2026-06-10', endDate: '2026-06-15', days: 5, reason: 'Family vacation', status: 'Pending', requestedOn: '2026-05-24' },
    { id: 'lv-2', employeeId: 'EMP-005', type: 'Sick', startDate: '2026-05-18', endDate: '2026-05-19', days: 2, reason: 'High fever', status: 'Approved', requestedOn: '2026-05-17', approvedBy: 'hr' },
    { id: 'lv-3', employeeId: 'EMP-006', type: 'Casual', startDate: '2026-05-02', endDate: '2026-05-02', days: 1, reason: 'Personal errand', status: 'Rejected', requestedOn: '2026-04-30', approvedBy: 'manager', comment: 'Critical client milestone on that day.' }
  ],
  leaveBalances: {
    'EMP-004': { Annual: 15, Sick: 8, Casual: 6 },
    'EMP-003': { Annual: 20, Sick: 10, Casual: 8 },
    'EMP-005': { Annual: 13, Sick: 6, Casual: 7 },
    'EMP-006': { Annual: 18, Sick: 10, Casual: 7 },
    'EMP-007': { Annual: 22, Sick: 12, Casual: 9 },
    'EMP-001': { Annual: 25, Sick: 15, Casual: 10 },
    'EMP-002': { Annual: 22, Sick: 12, Casual: 9 }
  },
  projects: [
    { id: 'proj-01', name: 'Apex Dashboard Refactor', code: 'APEX', description: 'Rebuilding core interface with modern components', budget: 120000, deadline: '2026-07-31', status: 'Active', managerId: 'EMP-003' },
    { id: 'proj-02', name: 'Global Talent Pipeline', code: 'GTP', description: 'Recruitment portal integration and onboarding automation', budget: 45000, deadline: '2026-08-15', status: 'Active', managerId: 'EMP-002' },
    { id: 'proj-03', name: 'East Asia Expansion Campaign', code: 'EA-EXP', description: 'Marketing drive for branch integration in Japan/Korea', budget: 300000, deadline: '2026-10-30', status: 'Planning', managerId: 'EMP-007' }
  ],
  tasks: [
    { id: 'tsk-1', projectId: 'proj-01', title: 'Design Glassmorphism Layout Schema', assigneeId: 'EMP-006', priority: 'High', status: 'In-Progress', deadline: '2026-05-30', description: 'Create CSS variables and design tokens for components.' },
    { id: 'tsk-2', projectId: 'proj-01', title: 'Optimize LocalStorage Data Sync Hook', assigneeId: 'EMP-004', priority: 'Medium', status: 'Completed', deadline: '2026-05-24', description: 'Implement state manager with JSON parser and sync triggers.' },
    { id: 'tsk-3', projectId: 'proj-01', title: 'Biometric Verification UI Elements', assigneeId: 'EMP-004', priority: 'High', status: 'To-Do', deadline: '2026-06-05', description: 'Mock scanner anim and check-in geolocation validation.' },
    { id: 'tsk-4', projectId: 'proj-02', title: 'Recruit 3 Backend Engineers', assigneeId: 'EMP-005', priority: 'High', status: 'In-Progress', deadline: '2026-06-20', description: 'Review candidates in screening and schedule panel interviews.' }
  ],
  payrollHistory: [
    { id: 'pay-1', employeeId: 'EMP-004', month: 'April 2026', basePay: 7916.67, bonus: 500.00, overtime: 120.00, deductions: 1820.00, netPay: 6716.67, status: 'Paid', processedOn: '2026-04-30' },
    { id: 'pay-2', employeeId: 'EMP-005', month: 'April 2026', basePay: 5666.67, bonus: 0.00, overtime: 0.00, deductions: 1190.00, netPay: 4476.67, status: 'Paid', processedOn: '2026-04-30' },
    { id: 'pay-3', employeeId: 'EMP-006', month: 'April 2026', basePay: 8750.00, bonus: 800.00, overtime: 350.00, deductions: 2150.00, netPay: 7750.00, status: 'Paid', processedOn: '2026-04-30' }
  ],
  performanceReviews: [
    { id: 'perf-1', employeeId: 'EMP-004', managerId: 'EMP-003', period: 'Q1 2026', kpis: { quality: 90, delivery: 85, teamWork: 95 }, rating: 4.5, feedback: 'Excellent frontend delivery. Self-motivated and proactive.', status: 'Finalized', updatedOn: '2026-04-15' },
    { id: 'perf-2', employeeId: 'EMP-006', managerId: 'EMP-003', period: 'Q1 2026', kpis: { quality: 95, delivery: 90, teamWork: 80 }, rating: 4.7, feedback: 'Spectacular layout ideas. Need to collaborate more with devs during early mockups.', status: 'Finalized', updatedOn: '2026-04-16' },
    { id: 'perf-3', employeeId: 'EMP-005', managerId: 'EMP-002', period: 'Q1 2026', kpis: { quality: 80, delivery: 80, teamWork: 85 }, rating: 3.8, feedback: 'Consistent performance. Great handling of candidate onboarding files.', status: 'Draft', updatedOn: '2026-05-10' }
  ],
  jobPostings: [
    { id: 'job-1', title: 'Senior Backend Developer (Node.js)', department: 'dept-eng', branch: 'br-01', description: 'Expert in asynchronous flow, microservices, and databases.', status: 'Open', postedDate: '2026-05-10' },
    { id: 'job-2', title: 'Lead Product Designer', department: 'dept-design', branch: 'br-02', description: 'Own the aesthetic direction of internal and external web apps.', status: 'Open', postedDate: '2026-05-15' },
    { id: 'job-3', title: 'HR Generalist', department: 'dept-hr', branch: 'br-01', description: 'Handle recruitment, onboarding, and internal employee support.', status: 'Draft', postedDate: '2026-05-24' }
  ],
  candidates: [
    { id: 'cand-1', jobId: 'job-1', name: 'Robert Downey', email: 'robert@tonystark.com', resume: 'robert_resume.pdf', status: 'Shortlisted', appliedDate: '2026-05-12', interviewScheduled: '2026-05-28 10:00 AM' },
    { id: 'cand-2', jobId: 'job-1', name: 'Clint Barton', email: 'hawkeye@avengers.org', resume: 'clint_bow.pdf', status: 'Applied', appliedDate: '2026-05-14', interviewScheduled: null },
    { id: 'cand-3', jobId: 'job-2', name: 'Natasha Romanoff', email: 'widow@shield.gov', resume: 'nat_agent.pdf', status: 'Interviewing', appliedDate: '2026-05-18', interviewScheduled: '2026-05-26 02:00 PM' }
  ],
  notifications: [
    { id: 'not-1', type: 'Leave Request', text: 'David Miller requested Annual Leave for June 10-15.', date: '2026-05-24', read: false },
    { id: 'not-2', type: 'Announcement', text: 'System backup schedule set for every Saturday 00:00 UTC.', date: '2026-05-25', read: true },
    { id: 'not-3', type: 'Project Allocation', text: 'Apex Dashboard Refactor allocated to department: Engineering.', date: '2026-05-22', read: true }
  ],
  securityLogs: [
    { id: 'sec-1', type: 'Backup', text: 'Cloud data backup completed successfully. Archive: bkp_20260523_001.json. Encrypted using AES-256.', timestamp: '2026-05-23 23:59:51', severity: 'Info' },
    { id: 'sec-2', type: 'Login', text: 'Successful Admin login from 192.168.1.10.', timestamp: '2026-05-25 09:00:23', severity: 'Info' },
    { id: 'sec-3', type: 'Settings', text: 'Security levels verified: 2FA initialized for admin dashboards.', timestamp: '2026-05-25 09:15:10', severity: 'Info' }
  ],
  promotions: [
    { id: 'prm-1', employeeId: 'EMP-004', proposedRole: 'Lead Frontend Engineer', proposedSalary: 110000, recommendedBy: 'EMP-003', status: 'Pending', requestedOn: '2026-05-24' }
  ]
};

// Key in LocalStorage
const STATE_KEY = 'enterprise_ems_state';

// Load state from localStorage or seed
function initAppState() {
  const saved = localStorage.getItem(STATE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error("Corrupted local state found. Re-seeding database.", e);
    }
  }
  // Store default state
  localStorage.setItem(STATE_KEY, JSON.stringify(DEFAULT_STATE));
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

// Get global state
export function getAppState() {
  return window.appState || (window.appState = initAppState());
}

// Save global state
export function saveAppState(newState) {
  window.appState = newState;
  localStorage.setItem(STATE_KEY, JSON.stringify(newState));
  // Dispatch state change event for reactive updates
  window.dispatchEvent(new CustomEvent('state-updated', { detail: newState }));
}

// Reset state to default seed
export function resetAppState() {
  const fresh = JSON.parse(JSON.stringify(DEFAULT_STATE));
  saveAppState(fresh);
  return fresh;
}

// Helper to update specific sub-collection in state
export function updateStateKey(key, callback) {
  const state = getAppState();
  if (state.hasOwnProperty(key)) {
    const updatedVal = callback(state[key]);
    state[key] = updatedVal;
    saveAppState(state);
  }
}

// Initialize on script load
window.appState = initAppState();
