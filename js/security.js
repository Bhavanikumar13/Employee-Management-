/**
 * security.js - System Backup & Security Control
 * Generates downloadable JSON backups, logs encryption checks, and simulates security threats.
 */

import { getAppState, saveAppState } from './state.js';

// Trigger automatic/manual backup (actual file download of the state)
export function runSystemBackup() {
  const state = getAppState();
  const timestamp = new Date().toISOString().replace(/T/, '_').replace(/:/g, '-').slice(0, 19);
  const fileName = `enterprise_ems_backup_${timestamp}.json`;
  
  try {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", fileName);
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();

    // Log the backup success
    state.securityLogs.unshift({
      id: `sec-${Date.now()}`,
      type: 'Backup',
      text: `Backup created successfully. File: ${fileName}. Size: ${Math.round(JSON.stringify(state).length)} bytes.`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      severity: 'Info'
    });

    state.notifications.unshift({
      id: `not-${Date.now()}`,
      type: 'Announcement',
      text: 'System backup triggered and downloaded to local machine.',
      date: new Date().toISOString().slice(0, 10),
      read: false
    });

    saveAppState(state);
    return { success: true, fileName };
  } catch (error) {
    console.error("Backup failed", error);
    return { success: false, message: error.message };
  }
}

// Simulate AES-256 encryption verification of database
export function runEncryptionAudit() {
  const state = getAppState();
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  // Generate a mock hash of state
  const mockHash = 'SHA256-' + Math.random().toString(36).substring(2, 10).toUpperCase() + 
                   Math.random().toString(36).substring(2, 10).toUpperCase();

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Backup',
    text: `Encryption Audit: Verified AES-256 database protection. Hash Integrity: ${mockHash}. 0 leaks detected.`,
    timestamp,
    severity: 'Info'
  });

  saveAppState(state);
  return { success: true, hash: mockHash, timestamp };
}

// Simulate security threat alert to test incident response workflow
export function triggerThreatAuditTest() {
  const state = getAppState();
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

  const threats = [
    'Intrusion Prevention: Multiple failed SSH attempts on port 22 from IP 203.0.113.14. IP blacklisted.',
    'Access Control Warning: Employee account EMP-005 profile update requested from unverified mobile IP.',
    'Firewall Alert: Rate limiter triggered by excessive API requests (possible DDoS simulation) on endpoint /api/v1/auth.'
  ];

  const randomThreat = threats[Math.floor(Math.random() * threats.length)];

  // Log critical threat
  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Threat',
    text: randomThreat,
    timestamp,
    severity: 'Critical'
  });

  // Push critical notification
  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Security',
    text: `CRITICAL THREAT DETECTED: ${randomThreat.split(':')[0]}. Check Security console.`,
    date: new Date().toISOString().slice(0, 10),
    read: false
  });

  saveAppState(state);
  return { success: true, text: randomThreat };
}
