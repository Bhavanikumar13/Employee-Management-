/**
 * performance.js - Performance & KPI Manager
 * Evaluates employee metrics, records ratings, and handles performance improvement plans.
 */

import { getAppState, saveAppState } from './state.js';

// Get reviews for specific employee or all
export function getPerformanceReviews(employeeId = null) {
  const state = getAppState();
  if (employeeId) {
    return state.performanceReviews.filter(r => r.employeeId === employeeId);
  }
  return state.performanceReviews;
}

// Create or update performance review
export function savePerformanceReview(employeeId, managerId, period, kpis, feedback, status = 'Finalized') {
  const state = getAppState();

  // Validate KPIs (0-100 range)
  const quality = Math.min(100, Math.max(0, parseInt(kpis.quality) || 0));
  const delivery = Math.min(100, Math.max(0, parseInt(kpis.delivery) || 0));
  const teamWork = Math.min(100, Math.max(0, parseInt(kpis.teamWork) || 0));

  // Compute 5-star equivalent rating
  const avgPercent = (quality + delivery + teamWork) / 3;
  const rating = parseFloat((avgPercent / 20).toFixed(2)); // Map 100 -> 5.0

  // Check if review already exists for this employee + period
  let review = state.performanceReviews.find(r => r.employeeId === employeeId && r.period === period);

  if (review) {
    review.managerId = managerId;
    review.kpis = { quality, delivery, teamWork };
    review.rating = rating;
    review.feedback = feedback;
    review.status = status;
    review.updatedOn = new Date().toISOString().slice(0, 10);
  } else {
    review = {
      id: `perf-${Date.now()}`,
      employeeId,
      managerId,
      period,
      kpis: { quality, delivery, teamWork },
      rating,
      feedback,
      status,
      updatedOn: new Date().toISOString().slice(0, 10)
    };
    state.performanceReviews.unshift(review);
  }

  // Create notifications and warning alerts for Poor Ratings (< 3.0)
  const emp = state.employees.find(e => e.id === employeeId);
  if (rating < 3.0 && status === 'Finalized') {
    state.notifications.unshift({
      id: `not-${Date.now()}`,
      type: 'Performance',
      text: `Performance Alert: ${emp.name} received rating of ${rating}/5. Performance Improvement Plan (PIP) triggered.`,
      date: review.updatedOn,
      read: false
    });
    
    state.securityLogs.unshift({
      id: `sec-${Date.now()}`,
      type: 'Settings',
      text: `PIP initialized automatically for ${emp.name} following Q1 assessment.`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      severity: 'Warning'
    });
  } else if (status === 'Finalized') {
    state.notifications.unshift({
      id: `not-${Date.now()}`,
      type: 'Performance',
      text: `New performance review published for ${emp.name} (Rating: ${rating}/5).`,
      date: review.updatedOn,
      read: false
    });
  }

  saveAppState(state);
  return { success: true, review };
}

// Generate rating color class based on rating score
export function getRatingBadgeClass(rating) {
  if (rating >= 4.5) return 'badge-success'; // Excellent
  if (rating >= 3.5) return 'badge-info';    // Good
  if (rating >= 3.0) return 'badge-warning'; // Average
  return 'badge-danger';                     // Critical (PIP triggered)
}
