import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Attendance, Department, Employee, MonthlySummary } from '../../core/models/models';
import { AttendanceService, DepartmentService, EmployeeService, ReportService } from '../../core/services/api.services';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

/**
 * Employee-wise monthly attendance + leave summary.
 * ADDITIONAL FEATURE: "Export CSV" downloads the table for HR / payroll.
 */
@Component({
  selector: 'app-monthly-view',
  standalone: true,
  imports: [RouterLink, FormsModule, DatePipe, StatusBadgeComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="h4 mb-0">Monthly attendance and leave</h2>
      <button class="btn btn-outline-success" (click)="exportCsv()" [disabled]="rows.length === 0">Export CSV</button>
    </div>

    <div class="row g-2 mb-3">
      <div class="col-md-3">
        <label class="form-label small mb-0" for="month">Month</label>
        <input id="month" type="month" class="form-control" [(ngModel)]="month">
      </div>
      <div class="col-md-3">
        <label class="form-label small mb-0" for="dept">Department</label>
        <select id="dept" class="form-select" [(ngModel)]="departmentId">
          <option value="">All departments</option>
          @for (d of departments; track d.id) {
            <option [value]="d.id">{{ d.departmentName }}</option>
          }
        </select>
      </div>
      <div class="col-md-4">
        <label class="form-label small mb-0" for="emp">Employee</label>
        <select id="emp" class="form-select" [(ngModel)]="employeeId">
          <option value="">All employees</option>
          @for (e of employees; track e.id) {
            <option [value]="e.id">{{ e.employeeCode }} - {{ e.fullName }}</option>
          }
        </select>
      </div>
      <div class="col-md-2 d-flex align-items-end">
        <button class="btn btn-primary w-100" (click)="load()">Show</button>
      </div>
    </div>

    <div class="card mb-4">
      @if (loading) {
        <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
      } @else if (rows.length === 0) {
        <div class="text-center text-muted p-5">No data for the selected filters.</div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr><th>Code</th><th>Employee</th><th>Department</th>
                <th class="text-end">Present / WFH</th><th class="text-end">Half days</th>
                <th class="text-end">Absent</th><th class="text-end">On leave</th>
                <th class="text-end">Approved leave days</th></tr>
            </thead>
            <tbody>
              @for (r of rows; track r.employeeId) {
                <tr>
                  <td>{{ r.employeeCode }}</td>
                  <td><a [routerLink]="['/employees', r.employeeId]">{{ r.employeeName }}</a></td>
                  <td>{{ r.departmentName }}</td>
                  <td class="text-end">{{ r.presentDays }}</td>
                  <td class="text-end">{{ r.halfDays }}</td>
                  <td class="text-end" [class.text-danger]="r.absentDays > 0">{{ r.absentDays }}</td>
                  <td class="text-end">{{ r.onLeaveDays }}</td>
                  <td class="text-end">{{ r.approvedLeaveDays }}</td>
                </tr>
              }
            </tbody>
            <tfoot class="table-light fw-bold">
              <tr>
                <td colspan="3">Total</td>
                <td class="text-end">{{ total('presentDays') }}</td>
                <td class="text-end">{{ total('halfDays') }}</td>
                <td class="text-end">{{ total('absentDays') }}</td>
                <td class="text-end">{{ total('onLeaveDays') }}</td>
                <td class="text-end">{{ total('approvedLeaveDays') }}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      }
    </div>

    @if (employeeId && daily.length > 0) {
      <div class="card"><div class="card-body">
        <h3 class="h6">Daily records of the selected employee</h3>
        <table class="table table-sm align-middle mb-0">
          <thead><tr><th>Date</th><th>Status</th><th>Check-in</th><th>Check-out</th><th>Remarks</th></tr></thead>
          <tbody>
            @for (a of daily; track a.id) {
              <tr>
                <td>{{ a.attendanceDate | date: 'EEE, dd MMM' }}</td>
                <td><app-status-badge [value]="a.attendanceStatus"></app-status-badge></td>
                <td>{{ a.checkIn ? a.checkIn.slice(0, 5) : '-' }}</td>
                <td>{{ a.checkOut ? a.checkOut.slice(0, 5) : '-' }}</td>
                <td>{{ a.remarks || '' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div></div>
    }
  `
})
export class MonthlyViewComponent implements OnInit {
  private readonly reports = inject(ReportService);
  private readonly attendanceService = inject(AttendanceService);
  private readonly employeeService = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly route = inject(ActivatedRoute);

  rows: MonthlySummary[] = [];
  daily: Attendance[] = [];
  employees: Employee[] = [];
  departments: Department[] = [];
  loading = false;
  month = '';
  employeeId = '';
  departmentId = '';

  ngOnInit(): void {
    const now = new Date();
    this.month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    this.employeeId = this.route.snapshot.queryParamMap.get('employeeId') ?? '';
    this.employeeService.list().subscribe((list) => (this.employees = list));
    this.departmentService.list().subscribe((list) => (this.departments = list));
    this.load();
  }

  load(): void {
    if (!this.month) {
      return;
    }
    const [year, month] = this.month.split('-').map(Number);
    this.loading = true;
    this.reports.monthly({ year, month, employeeId: this.employeeId, departmentId: this.departmentId }).subscribe({
      next: (data) => { this.rows = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
    if (this.employeeId) {
      this.attendanceService.list({ employeeId: this.employeeId, month: this.month })
        .subscribe((list) => (this.daily = [...list].reverse()));
    } else {
      this.daily = [];
    }
  }

  total(field: keyof MonthlySummary): number {
    return this.rows.reduce((sum, r) => sum + Number(r[field]), 0);
  }

  exportCsv(): void {
    const header = ['Code', 'Employee', 'Department', 'Present/WFH', 'Half days', 'Absent', 'On leave', 'Approved leave days'];
    const lines = this.rows.map((r) => [
      r.employeeCode, r.employeeName, r.departmentName,
      r.presentDays, r.halfDays, r.absentDays, r.onLeaveDays, r.approvedLeaveDays
    ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','));
    const csv = [header.join(','), ...lines].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-summary-${this.month}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
