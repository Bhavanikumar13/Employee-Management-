/**
 * reports.js - SVG Analytics Charts Generator
 * Programmatically builds gorgeous, responsive, animated SVG charts for dashboard reporting.
 */

import { getAppState } from './state.js';
import { getDepartmentHeadcountStats } from './departments.js';
import { getPerformanceReviews } from './performance.js';

// Helper to clear and inject HTML safely
function renderToContainer(containerId, html) {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = html;
  }
}

// 1. Bar Chart: Salary Expenditure by Department
export function renderSalaryReportChart(containerId) {
  const stats = getDepartmentHeadcountStats();
  
  // Find max salary for scaling
  const maxSalary = Math.max(...stats.map(s => s.totalSalary), 50000);
  
  const width = 600;
  const height = 300;
  const paddingLeft = 140;
  const paddingRight = 30;
  const paddingTop = 20;
  const paddingBottom = 40;
  
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  
  let barRows = '';
  
  stats.forEach((dept, index) => {
    const y = paddingTop + index * (chartHeight / stats.length) + 8;
    const barHeight = 22;
    const barWidth = dept.totalSalary > 0 ? (dept.totalSalary / maxSalary) * chartWidth : 5;
    
    // Gradient definitions are defined in the SVG wrapper below
    barRows += `
      <g class="chart-bar-group" style="cursor: pointer;">
        <!-- Label -->
        <text x="${paddingLeft - 15}" y="${y + barHeight - 6}" font-size="12" fill="var(--text-secondary)" text-anchor="end" font-weight="600">
          ${dept.code}
        </text>
        
        <!-- Background track -->
        <rect x="${paddingLeft}" y="${y}" width="${chartWidth}" height="${barHeight}" fill="rgba(255, 255, 255, 0.03)" rx="4" />
        
        <!-- Active bar with gradient -->
        <rect x="${paddingLeft}" y="${y}" width="${barWidth}" height="${barHeight}" fill="url(#bar-gradient)" rx="4" class="animated-bar">
          <title>$${dept.totalSalary.toLocaleString()} (Active Budget: $${dept.budget.toLocaleString()})</title>
        </rect>
        
        <!-- Value Label -->
        <text x="${paddingLeft + barWidth + 8}" y="${y + barHeight - 6}" font-size="11" fill="var(--text-primary)" font-weight="700">
          $${Math.round(dept.totalSalary / 1000)}k
        </text>
      </g>
    `;
  });

  const svg = `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="100%" class="svg-chart">
      <defs>
        <linearGradient id="bar-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#3b82f6" />
          <stop offset="100%" stop-color="#10b981" />
        </linearGradient>
        <style>
          .animated-bar {
            transform-origin: left;
            animation: growBar 1s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          }
          @keyframes growBar {
            from { transform: scaleX(0); }
            to { transform: scaleX(1); }
          }
          .chart-bar-group:hover rect {
            fill: #60a5fa;
            transition: fill 0.2s ease;
          }
        </style>
      </defs>
      
      <!-- Grid lines -->
      <line x1="${paddingLeft}" y1="${paddingTop}" x2="${paddingLeft}" y2="${height - paddingBottom}" stroke="rgba(255,255,255,0.1)" stroke-width="1" />
      <line x1="${paddingLeft + chartWidth / 2}" y1="${paddingTop}" x2="${paddingLeft + chartWidth / 2}" y2="${height - paddingBottom}" stroke="rgba(255,255,255,0.05)" stroke-dasharray="4" />
      <line x1="${paddingLeft + chartWidth}" y1="${paddingTop}" x2="${paddingLeft + chartWidth}" y2="${height - paddingBottom}" stroke="rgba(255,255,255,0.05)" stroke-dasharray="4" />
      
      <!-- Axis Tick Labels -->
      <text x="${paddingLeft}" y="${height - 20}" font-size="10" fill="var(--text-secondary)" text-anchor="middle">$0</text>
      <text x="${paddingLeft + chartWidth / 2}" y="${height - 20}" font-size="10" fill="var(--text-secondary)" text-anchor="middle">$${Math.round(maxSalary / 2000)}k</text>
      <text x="${paddingLeft + chartWidth}" y="${height - 20}" font-size="10" fill="var(--text-secondary)" text-anchor="middle">$${Math.round(maxSalary / 1000)}k</text>
      
      ${barRows}
    </svg>
  `;
  
  renderToContainer(containerId, svg);
}

// 2. Line Chart: Attendance Rates Trend (Last 5 days)
export function renderAttendanceReportChart(containerId) {
  const state = getAppState();
  const totalEmployees = state.employees.filter(e => e.status === 'Active').length || 1;
  
  // Create last 5 days (excluding Sundays for clean org simulation)
  const days = [];
  const d = new Date();
  let count = 0;
  while (count < 5) {
    const dayOfWeek = d.getDay();
    if (dayOfWeek !== 0) { // Skip Sundays
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      days.unshift(`${year}-${month}-${day}`);
      count++;
    }
    d.setDate(d.getDate() - 1);
  }

  // Calculate rate for each day
  const dataPoints = days.map(dayStr => {
    const activeCount = state.attendance.filter(r => r.date === dayStr).length;
    const rate = Math.round((activeCount / totalEmployees) * 100);
    // If no entries (future or weekend without checks), randomize slightly for simulation look (85% - 98%)
    const displayRate = activeCount > 0 ? rate : Math.floor(82 + Math.random() * 16);
    
    // Label as MM/DD
    const labelParts = dayStr.split('-');
    const label = `${labelParts[1]}/${labelParts[2]}`;
    return { label, value: displayRate };
  });

  const width = 600;
  const height = 300;
  const paddingLeft = 40;
  const paddingRight = 30;
  const paddingTop = 30;
  const paddingBottom = 40;
  
  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  
  // Map points to SVG coordinates
  const points = dataPoints.map((pt, index) => {
    const x = paddingLeft + (index * (chartWidth / (dataPoints.length - 1)));
    // Value represents 0% to 100% attendance rate
    const y = paddingTop + chartHeight - (pt.value / 100) * chartHeight;
    return { x, y, label: pt.label, value: pt.value };
  });

  // Build path string
  let pathD = '';
  points.forEach((pt, index) => {
    if (index === 0) {
      pathD += `M ${pt.x} ${pt.y}`;
    } else {
      pathD += ` L ${pt.x} ${pt.y}`;
    }
  });

  // Area under line
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`;

  let dots = '';
  let labels = '';
  points.forEach((pt) => {
    dots += `
      <g class="chart-dot-group">
        <circle cx="${pt.x}" cy="${pt.y}" r="5" fill="#f59e0b" stroke="#ffffff" stroke-width="2" class="chart-dot" />
        <text x="${pt.x}" y="${pt.y - 10}" font-size="10" font-weight="700" fill="var(--text-primary)" text-anchor="middle">
          ${pt.value}%
        </text>
      </g>
    `;
    labels += `
      <text x="${pt.x}" y="${height - 15}" font-size="11" fill="var(--text-secondary)" text-anchor="middle" font-weight="600">
        ${pt.label}
      </text>
    `;
  });

  const svg = `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="100%" class="svg-chart">
      <defs>
        <linearGradient id="area-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.3" />
          <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.0" />
        </linearGradient>
        <style>
          .chart-line {
            stroke-dasharray: 1000;
            stroke-dashoffset: 1000;
            animation: drawLine 2s ease forwards;
          }
          .chart-area {
            opacity: 0;
            animation: fadeIn 1s ease 1s forwards;
          }
          @keyframes drawLine {
            to { stroke-dashoffset: 0; }
          }
          @keyframes fadeIn {
            to { opacity: 1; }
          }
        </style>
      </defs>
      
      <!-- Horizontal grid guidelines -->
      <line x1="${paddingLeft}" y1="${paddingTop}" x2="${width - paddingRight}" y2="${paddingTop}" stroke="rgba(255,255,255,0.05)" />
      <line x1="${paddingLeft}" y1="${paddingTop + chartHeight / 2}" x2="${width - paddingRight}" y2="${paddingTop + chartHeight / 2}" stroke="rgba(255,255,255,0.05)" />
      <line x1="${paddingLeft}" y1="${height - paddingBottom}" x2="${width - paddingRight}" y2="${height - paddingBottom}" stroke="rgba(255,255,255,0.1)" stroke-width="1.5" />
      
      <!-- Area under the curve -->
      <path d="${areaD}" fill="url(#area-gradient)" class="chart-area" />
      
      <!-- Main Line -->
      <path d="${pathD}" fill="none" stroke="#f59e0b" stroke-width="3" class="chart-line" />
      
      ${dots}
      ${labels}
    </svg>
  `;

  renderToContainer(containerId, svg);
}

// 3. Donut Chart: Performance Rating Distribution
export function renderPerformanceReportChart(containerId) {
  const reviews = getPerformanceReviews();
  
  // Categorize reviews
  let excellent = 0; // 4.5+
  let good = 0;      // 3.5 - 4.4
  let average = 0;   // 3.0 - 3.4
  let critical = 0;  // < 3.0

  reviews.forEach(r => {
    if (r.status === 'Finalized') {
      if (r.rating >= 4.5) excellent++;
      else if (r.rating >= 3.5) good++;
      else if (r.rating >= 3.0) average++;
      else critical++;
    }
  });

  const total = excellent + good + average + critical || 1;
  
  // Percentages
  const pEx = Math.round((excellent / total) * 100);
  const pGd = Math.round((good / total) * 100);
  const pAv = Math.round((average / total) * 100);
  const pCr = Math.round((critical / total) * 100);

  // SVG Donut calculation constants
  // Circle radius r = 50, circum = 2 * PI * r = 314.16
  const r = 50;
  const circum = 2 * Math.PI * r;
  const center = 100;

  // Compute strokes
  const sEx = (excellent / total) * circum;
  const sGd = (good / total) * circum;
  const sAv = (average / total) * circum;
  const sCr = (critical / total) * circum;

  // Offsets
  const oEx = 0;
  const oGd = sEx;
  const oAv = sEx + sGd;
  const oCr = sEx + sGd + sAv;

  const svg = `
    <svg viewBox="0 0 350 200" width="100%" height="100%" class="svg-chart">
      <defs>
        <style>
          .donut-segment {
            animation: donutDraw 1.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
          }
          @keyframes donutDraw {
            from { stroke-dasharray: 0 315; }
          }
        </style>
      </defs>
      
      <!-- Donut segments -->
      <g transform="rotate(-90 ${center} ${center})">
        <!-- Background track -->
        <circle cx="${center}" cy="${center}" r="${r}" fill="transparent" stroke="rgba(255,255,255,0.05)" stroke-width="18" />
        
        <!-- Excellent (Green) -->
        ${excellent > 0 ? `
        <circle cx="${center}" cy="${center}" r="${r}" fill="transparent" stroke="#10b981" stroke-width="18"
          stroke-dasharray="${sEx} ${circum - sEx}" stroke-dashoffset="-${oEx}" class="donut-segment">
          <title>Excellent: ${excellent} reviews (${pEx}%)</title>
        </circle>` : ''}
        
        <!-- Good (Blue) -->
        ${good > 0 ? `
        <circle cx="${center}" cy="${center}" r="${r}" fill="transparent" stroke="#3b82f6" stroke-width="18"
          stroke-dasharray="${sGd} ${circum - sGd}" stroke-dashoffset="-${oGd}" class="donut-segment">
          <title>Good: ${good} reviews (${pGd}%)</title>
        </circle>` : ''}
        
        <!-- Average (Orange) -->
        ${average > 0 ? `
        <circle cx="${center}" cy="${center}" r="${r}" fill="transparent" stroke="#f59e0b" stroke-width="18"
          stroke-dasharray="${sAv} ${circum - sAv}" stroke-dashoffset="-${oAv}" class="donut-segment">
          <title>Average: ${average} reviews (${pAv}%)</title>
        </circle>` : ''}
        
        <!-- Critical/PIP (Red) -->
        ${critical > 0 ? `
        <circle cx="${center}" cy="${center}" r="${r}" fill="transparent" stroke="#ef4444" stroke-width="18"
          stroke-dasharray="${sCr} ${circum - sCr}" stroke-dashoffset="-${oCr}" class="donut-segment">
          <title>PIP Alert: ${critical} reviews (${pCr}%)</title>
        </circle>` : ''}
      </g>
      
      <!-- Inner text -->
      <text x="${center}" y="${center + 5}" font-size="14" font-weight="700" fill="var(--text-primary)" text-anchor="middle">
        ${reviews.filter(r => r.status === 'Finalized').length} Total
      </text>
      <text x="${center}" y="${center + 18}" font-size="10" fill="var(--text-secondary)" text-anchor="middle">
        Assessments
      </text>
      
      <!-- Legend -->
      <g transform="translate(200, 35)" font-size="12" font-family="Inter, sans-serif">
        <g transform="translate(0, 0)">
          <rect width="12" height="12" fill="#10b981" rx="2" />
          <text x="20" y="10" fill="var(--text-primary)" font-weight="600">Excellent (4.5+) [${pEx}%]</text>
        </g>
        <g transform="translate(0, 30)">
          <rect width="12" height="12" fill="#3b82f6" rx="2" />
          <text x="20" y="10" fill="var(--text-primary)" font-weight="600">Good (3.5-4.4) [${pGd}%]</text>
        </g>
        <g transform="translate(0, 60)">
          <rect width="12" height="12" fill="#f59e0b" rx="2" />
          <text x="20" y="10" fill="var(--text-primary)" font-weight="600">Average (3.0-3.4) [${pAv}%]</text>
        </g>
        <g transform="translate(0, 90)">
          <rect width="12" height="12" fill="#ef4444" rx="2" />
          <text x="20" y="10" fill="var(--text-primary)" font-weight="600">PIP Alert (&lt;3.0) [${pCr}%]</text>
        </g>
      </g>
    </svg>
  `;

  renderToContainer(containerId, svg);
}
