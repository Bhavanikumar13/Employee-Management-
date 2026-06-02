/**
 * payroll.js - Payroll Ledger & Calculations
 * Computes monthly salaries, tax brackets, overtime earnings, and generates printable payslips.
 */

import { getAppState, saveAppState } from './state.js';
import { getTodayDateString } from './attendance.js';

// Calculate individual payroll estimates for a given month (e.g., 'May 2026')
export function calculateEmployeePayrollDetails(employeeId, month, inputBonus = 0) {
  const state = getAppState();
  const emp = state.employees.find(e => e.id === employeeId);
  if (!emp) return null;

  // Monthly Base Pay
  const basePay = parseFloat((emp.salary / 12).toFixed(2));
  
  // Calculate Overtime Pay from Attendance logs in this month
  // Search attendance logs matching this employee and date beginning with target month prefix
  // For 'May 2026', let's match dates containing '2026-05'
  const yearMonth = '2026-05'; // default for demo
  const monthlyLogs = state.attendance.filter(r => 
    r.employeeId === employeeId && 
    r.date.startsWith(yearMonth)
  );

  const overtimeHours = monthlyLogs.reduce((sum, r) => {
    if (r.hours && r.hours > 8) return sum + (r.hours - 8);
    return sum;
  }, 0);

  const overtimeRate = 45; // $45 per hour overtime
  const overtimePay = parseFloat((overtimeHours * overtimeRate).toFixed(2));
  
  const bonus = parseFloat(inputBonus) || 0;
  const grossPay = basePay + bonus + overtimePay;

  // Tax brackets simulation
  const taxRate = 0.20; // 20% federal/state tax
  const healthInsuranceRate = 0.04; // 4% insurance
  const pensionFundRate = 0.03; // 3% retirement matching

  const taxes = parseFloat((grossPay * taxRate).toFixed(2));
  const benefits = parseFloat((grossPay * healthInsuranceRate).toFixed(2));
  const pension = parseFloat((grossPay * pensionFundRate).toFixed(2));

  const totalDeductions = parseFloat((taxes + benefits + pension).toFixed(2));
  const netPay = parseFloat((grossPay - totalDeductions).toFixed(2));

  return {
    employeeId,
    name: emp.name,
    designation: emp.designation,
    department: emp.department,
    branch: emp.branch,
    month,
    basePay,
    bonus,
    overtimeHours: parseFloat(overtimeHours.toFixed(1)),
    overtimePay,
    grossPay: parseFloat(grossPay.toFixed(2)),
    deductions: {
      incomeTax: taxes,
      medical: benefits,
      providentFund: pension,
      total: totalDeductions
    },
    netPay
  };
}

// Process and execute payroll run for the entire organization
export function executeMonthlyPayroll(month, bonuses = {}) {
  const state = getAppState();
  
  // Prevent duplicate runs for the same month
  const duplicate = state.payrollHistory.some(p => p.month === month);
  if (duplicate) {
    return { success: false, message: `Payroll for ${month} has already been processed.` };
  }

  const processedCount = 0;
  const activeEmployees = state.employees.filter(e => e.status === 'Active');
  
  activeEmployees.forEach(emp => {
    const bonus = bonuses[emp.id] || 0;
    const calc = calculateEmployeePayrollDetails(emp.id, month, bonus);
    
    if (calc) {
      state.payrollHistory.unshift({
        id: `pay-${Date.now()}-${emp.id}`,
        employeeId: emp.id,
        month,
        basePay: calc.basePay,
        bonus: calc.bonus,
        overtime: calc.overtimePay,
        deductions: calc.deductions.total,
        netPay: calc.netPay,
        status: 'Paid',
        processedOn: getTodayDateString(),
        // Save breakdowns for rendering payslip
        breakdown: {
          gross: calc.grossPay,
          tax: calc.deductions.incomeTax,
          medical: calc.deductions.medical,
          pension: calc.deductions.providentFund,
          overtimeHours: calc.overtimeHours
        }
      });
    }
  });

  state.securityLogs.unshift({
    id: `sec-${Date.now()}`,
    type: 'Backup',
    text: `Payroll run for ${month} executed successfully. Accounts credited: ${activeEmployees.length}.`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    severity: 'Info'
  });

  state.notifications.unshift({
    id: `not-${Date.now()}`,
    type: 'Payroll',
    text: `Monthly salaries for ${month} have been processed and distributed.`,
    date: getTodayDateString(),
    read: false
  });

  saveAppState(state);
  return { success: true, count: activeEmployees.length };
}

// Generate an HTML string formatted for printing/downloading a payslip
export function generatePayslipHTML(payrollRecord, employee) {
  const breakdown = payrollRecord.breakdown || {
    gross: payrollRecord.basePay + payrollRecord.bonus + payrollRecord.overtime,
    tax: parseFloat((payrollRecord.netPay * 0.2).toFixed(2)),
    medical: parseFloat((payrollRecord.netPay * 0.04).toFixed(2)),
    pension: parseFloat((payrollRecord.netPay * 0.03).toFixed(2)),
    overtimeHours: 0
  };

  return `
    <html>
    <head>
      <title>Payslip - ${payrollRecord.month}</title>
      <style>
        body { font-family: 'Inter', sans-serif; color: #1e293b; padding: 40px; margin: 0; background: #ffffff; }
        .payslip-container { border: 1px solid #e2e8f0; padding: 30px; border-radius: 12px; max-width: 800px; margin: 0 auto; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; }
        .company-logo { font-size: 24px; font-weight: 800; color: #1e3a8a; }
        .payslip-title { text-align: right; }
        .payslip-title h2 { margin: 0; color: #2563eb; font-size: 22px; }
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 30px 0; font-size: 14px; }
        .info-block div { margin-bottom: 8px; }
        .label { font-weight: 600; color: #64748b; display: inline-block; width: 140px; }
        .value { color: #0f172a; }
        .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        .table th { background: #f8fafc; color: #475569; font-weight: 600; text-align: left; padding: 12px; border-bottom: 1px solid #e2e8f0; }
        .table td { padding: 12px; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
        .total-row { font-weight: 700; background: #f8fafc; border-top: 2px solid #e2e8f0; }
        .summary-box { display: flex; justify-content: flex-end; margin-top: 30px; }
        .net-pay-card { background: #eff6ff; border: 1px solid #bfdbfe; padding: 20px; border-radius: 8px; text-align: right; min-width: 250px; }
        .net-pay-card h3 { margin: 0 0 10px 0; color: #1e40af; font-size: 16px; }
        .net-pay-amount { font-size: 28px; font-weight: 800; color: #2563eb; }
        .footer { text-align: center; margin-top: 50px; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px; }
        @media print {
          body { padding: 0; background: none; }
          .payslip-container { border: none; box-shadow: none; padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="payslip-container">
        <div class="header">
          <div class="company-logo">⚡ ENTERPRISE EMS</div>
          <div class="payslip-title">
            <h2>PAYSLIP ADVICE</h2>
            <span style="font-size: 14px; color: #64748b;">Statement for ${payrollRecord.month}</span>
          </div>
        </div>
        
        <div class="info-grid">
          <div class="info-block">
            <div><span class="label">Employee ID:</span><span class="value">${employee.id}</span></div>
            <div><span class="label">Employee Name:</span><span class="value">${employee.name}</span></div>
            <div><span class="label">Designation:</span><span class="value">${employee.designation}</span></div>
            <div><span class="label">Department:</span><span class="value">${employee.department.replace('dept-', '').toUpperCase()}</span></div>
          </div>
          <div class="info-block">
            <div><span class="label">Pay Period:</span><span class="value">${payrollRecord.month}</span></div>
            <div><span class="label">Payment Date:</span><span class="value">${payrollRecord.processedOn}</span></div>
            <div><span class="label">Payment Status:</span><span class="value" style="color: #16a34a; font-weight: bold;">${payrollRecord.status}</span></div>
            <div><span class="label">Method:</span><span class="value">Direct Bank Deposit</span></div>
          </div>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>Earnings</th>
              <th style="text-align: right;">Amount</th>
              <th>Deductions</th>
              <th style="text-align: right;">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Basic Salary</td>
              <td style="text-align: right;">$${payrollRecord.basePay.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              <td>Federal & State Taxes</td>
              <td style="text-align: right;">$${breakdown.tax.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
            <tr>
              <td>Performance Bonus</td>
              <td style="text-align: right;">$${payrollRecord.bonus.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              <td>Health & Dental Insurance</td>
              <td style="text-align: right;">$${breakdown.medical.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
            <tr>
              <td>Overtime Pay (${breakdown.overtimeHours || 0} hrs)</td>
              <td style="text-align: right;">$${payrollRecord.overtime.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              <td>Retirement Fund Contribution</td>
              <td style="text-align: right;">$${breakdown.pension.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
            <tr class="total-row">
              <td>Gross Earnings</td>
              <td style="text-align: right;">$${(payrollRecord.basePay + payrollRecord.bonus + payrollRecord.overtime).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
              <td>Total Deductions</td>
              <td style="text-align: right;">$${payrollRecord.deductions.toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
            </tr>
          </tbody>
        </table>

        <div class="summary-box">
          <div class="net-pay-card">
            <h3>NET TAKE-HOME PAY</h3>
            <div class="net-pay-amount">$${payrollRecord.netPay.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          </div>
        </div>

        <div class="footer">
          This is a system generated document and does not require a physical signature.<br/>
          Enterprise EMS Ltd &copy; 2026. All rights reserved. Confidential.
        </div>
      </div>
    </body>
    </html>
  `;
}
