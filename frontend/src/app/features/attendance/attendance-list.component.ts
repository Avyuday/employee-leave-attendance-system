import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Attendance, Employee } from '../../core/models/models';
import { AttendanceService, EmployeeService } from '../../core/services/api.services';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-attendance-list',
  standalone: true,
  imports: [RouterLink, FormsModule, DatePipe, StatusBadgeComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="h4 mb-0">Daily attendance</h2>
      <div>
        <a class="btn btn-outline-primary me-2" routerLink="/attendance/monthly">Monthly view</a>
        <a class="btn btn-primary" routerLink="/attendance/new">+ Mark attendance</a>
      </div>
    </div>

    <div class="row g-2 mb-3">
      <div class="col-md-4">
        <select class="form-select" [ngModel]="employeeId" (ngModelChange)="employeeId = $event; load()">
          <option value="">All employees</option>
          @for (e of employees; track e.id) {
            <option [value]="e.id">{{ e.employeeCode }} - {{ e.fullName }}</option>
          }
        </select>
      </div>
      <div class="col-md-3">
        <input type="date" class="form-control" [ngModel]="date" (ngModelChange)="date = $event; load()">
      </div>
      <div class="col-md-2">
        <button class="btn btn-outline-secondary w-100" (click)="clear()">Clear filters</button>
      </div>
    </div>

    <div class="card">
      @if (loading) {
        <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
      } @else if (items.length === 0) {
        <div class="text-center text-muted p-5">No attendance records found.</div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr><th>Date</th><th>Employee</th><th>Status</th><th>Check-in</th><th>Check-out</th>
                <th>Remarks</th><th class="text-end">Actions</th></tr>
            </thead>
            <tbody>
              @for (a of items; track a.id) {
                <tr>
                  <td>{{ a.attendanceDate | date: 'EEE, dd MMM yyyy' }}</td>
                  <td>{{ a.employeeName }} <small class="text-muted">({{ a.employeeCode }})</small></td>
                  <td><app-status-badge [value]="a.attendanceStatus"></app-status-badge></td>
                  <td>{{ a.checkIn ? a.checkIn.slice(0, 5) : '-' }}</td>
                  <td>{{ a.checkOut ? a.checkOut.slice(0, 5) : '-' }}</td>
                  <td>{{ a.remarks || '' }}</td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/attendance', a.id, 'edit']">Correct</a>
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(a)">Delete</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `
})
export class AttendanceListComponent implements OnInit {
  private readonly service = inject(AttendanceService);
  private readonly employeeService = inject(EmployeeService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  items: Attendance[] = [];
  employees: Employee[] = [];
  loading = false;
  employeeId = '';
  date = '';

  ngOnInit(): void {
    this.employeeService.list().subscribe((list) => (this.employees = list));
    this.load();
  }

  load(): void {
    this.loading = true;
    this.service.list({ employeeId: this.employeeId, date: this.date }).subscribe({
      next: (data) => { this.items = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  clear(): void {
    this.employeeId = '';
    this.date = '';
    this.load();
  }

  async remove(a: Attendance): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete attendance record',
      message: `Delete the record of ${a.employeeName} on ${a.attendanceDate}?`,
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) {
      return;
    }
    this.service.delete(a.id).subscribe({
      next: () => { this.notify.success('Attendance record deleted'); this.load(); }
    });
  }
}
