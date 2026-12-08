import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Employee, LeaveRequest } from '../../core/models/models';
import { EmployeeService, LeaveRequestService } from '../../core/services/api.services';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-leave-request-list',
  standalone: true,
  imports: [RouterLink, FormsModule, DatePipe, StatusBadgeComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="h4 mb-0">Leave requests</h2>
      <a class="btn btn-primary" routerLink="/leave-requests/new">+ New request</a>
    </div>

    <div class="row g-2 mb-3 align-items-center">
      <div class="col-lg-7">
        <div class="btn-group" role="group" aria-label="Status filter">
          @for (t of tabs; track t.value) {
            <button type="button" class="btn btn-sm"
                    [class.btn-primary]="status === t.value" [class.btn-outline-primary]="status !== t.value"
                    (click)="setStatus(t.value)">{{ t.label }}</button>
          }
        </div>
      </div>
      <div class="col-lg-5">
        <select class="form-select" [ngModel]="employeeId" (ngModelChange)="employeeId = $event; load()">
          <option value="">All employees</option>
          @for (e of employees; track e.id) {
            <option [value]="e.id">{{ e.employeeCode }} - {{ e.fullName }}</option>
          }
        </select>
      </div>
    </div>

    <div class="card">
      @if (loading) {
        <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
      } @else if (items.length === 0) {
        <div class="text-center text-muted p-5">No leave requests found.</div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr><th>#</th><th>Employee</th><th>Leave type</th><th>From</th><th>To</th>
                <th class="text-end">Days</th><th>Status</th><th class="text-end">Actions</th></tr>
            </thead>
            <tbody>
              @for (r of items; track r.id) {
                <tr>
                  <td>{{ r.id }}</td>
                  <td>{{ r.employeeName }} <small class="text-muted">({{ r.employeeCode }})</small></td>
                  <td>{{ r.leaveTypeName }}</td>
                  <td>{{ r.fromDate | date: 'dd MMM yyyy' }}</td>
                  <td>{{ r.toDate | date: 'dd MMM yyyy' }}</td>
                  <td class="text-end">{{ r.totalDays }}</td>
                  <td><app-status-badge [value]="r.status"></app-status-badge></td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-sm" [class.btn-primary]="r.status === 'PENDING'"
                       [class.btn-outline-secondary]="r.status !== 'PENDING'" [routerLink]="['/leave-requests', r.id]">
                      {{ r.status === 'PENDING' ? 'Review' : 'View' }}
                    </a>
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
export class LeaveRequestListComponent implements OnInit {
  private readonly service = inject(LeaveRequestService);
  private readonly employeeService = inject(EmployeeService);
  private readonly route = inject(ActivatedRoute);

  items: LeaveRequest[] = [];
  employees: Employee[] = [];
  loading = false;
  status = '';
  employeeId = '';

  readonly tabs = [
    { value: '', label: 'All' },
    { value: 'PENDING', label: 'Review queue (Pending)' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'CANCELLED', label: 'Cancelled' }
  ];

  ngOnInit(): void {
    this.status = this.route.snapshot.queryParamMap.get('status') ?? '';
    this.employeeService.list().subscribe((list) => (this.employees = list));
    this.load();
  }

  setStatus(value: string): void {
    this.status = value;
    this.load();
  }

  load(): void {
    this.loading = true;
    this.service.list({ status: this.status, employeeId: this.employeeId }).subscribe({
      next: (data) => { this.items = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }
}
