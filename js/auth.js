/**
 * auth.js - Authentication & Role Manager
 * Handles login validation, role-based checks, password resets, and simulated OTP/2FA.
 */

import { getAppState, saveAppState, updateStateKey } from './state.js';

// Get currently logged-in user
export function getCurrentUser() {
  const state = getAppState();
  return state.currentUser;
}

// Log in user
export function login(usernameOrEmail, password) {
  const state = getAppState();
  const searchKey = usernameOrEmail.toLowerCase().trim();
  
  // Find employee by email or username
  const user = state.employees.find(emp => 
    emp.email.toLowerCase() === searchKey || 
    emp.username.toLowerCase() === searchKey
  );

  if (!user) {
    return { success: false, message: 'Invalid username or email address.' };
  }

  if (user.password !== password) {
    return { success: false, message: 'Incorrect password.' };
  }

  if (user.status !== 'Active') {
    return { success: false, message: 'Account is deactivated. Contact HR.' };
  }

  // Set user session in state
  state.currentUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    designation: user.designation,
    department: user.department,
    branch: user.branch,
    avatar: user.avatar,
    username: user.username
  };

  // Add security log
  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Login',
    text: `User ${user.name} (${user.role.toUpperCase()}) logged in successfully.`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Info'
  });

  saveAppState(state);
  return { success: true, user: state.currentUser };
}

// Log out user
export function logout() {
  const state = getAppState();
  if (state.currentUser) {
    // Log sign out
    state.securityLogs.unshift({
      id: `sec-${Date.now()}`,
      type: 'Login',
      text: `User ${state.currentUser.name} signed out.`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      severity: 'Info'
    });
  }
  state.currentUser = null;
  saveAppState(state);
}

// Switch role directly (convenience for demo testing)
export function switchRole(roleName) {
  const state = getAppState();
  
  // Find first user with this role to mirror
  const matchingUser = state.employees.find(emp => emp.role === roleName);
  if (!matchingUser) {
    return { success: false, message: `No mock employee found with role: ${roleName}` };
  }

  state.currentUser = {
    id: matchingUser.id,
    name: matchingUser.name,
    email: matchingUser.email,
    role: matchingUser.role,
    designation: matchingUser.designation,
    department: matchingUser.department,
    branch: matchingUser.branch,
    avatar: matchingUser.avatar,
    username: matchingUser.username
  };

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Settings',
    text: `Demo mode: Directly switched current user session to ${matchingUser.name} (${roleName.toUpperCase()}).`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Info'
  });

  saveAppState(state);
  return { success: true, user: state.currentUser };
}

// Simulated Password Reset: request OTP code
export function requestPasswordReset(email) {
  const state = getAppState();
  const emailLower = email.toLowerCase().trim();
  const user = state.employees.find(emp => emp.email.toLowerCase() === emailLower);

  if (!user) {
    return { success: false, message: 'Email address not found in system.' };
  }

  // Generate 4 digit OTP code
  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  
  // Save OTP in system notifications or temporary storage
  // In our client-side app, we will push a notification and output it so the user can easily see it
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Security',
    text: `Password reset OTP for ${user.name} (${user.email}) is: ${otp}. Code expires in 5 minutes.`,
    date: new Date().toISOString().slice(0, 10),
    read: false
  });

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Settings',
    text: `Password reset OTP generated for ${user.name}.`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Warning'
  });

  saveAppState(state);
  return { success: true, otp, message: 'OTP sent! Check notifications panel or alert box for details.' };
}

// Verify OTP and reset password
export function verifyAndResetPassword(email, otp, actualOtp, newPassword) {
  if (otp !== actualOtp) {
    return { success: false, message: 'Invalid OTP code. Please check notifications.' };
  }

  const state = getAppState();
  const userIndex = state.employees.findIndex(emp => emp.email.toLowerCase() === email.toLowerCase().trim());

  if (userIndex === -1) {
    return { success: false, message: 'Employee records mismatch.' };
  }

  // Update password in state database
  state.employees[userIndex].password = newPassword;

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Settings',
    text: `Password updated successfully for employee ${state.employees[userIndex].name}.`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Warning'
  });

  saveAppState(state);
  return { success: true, message: 'Password updated successfully! Please log in with your new password.' };
}
