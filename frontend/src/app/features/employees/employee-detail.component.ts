import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Employee, LeaveBalance, LeaveRequest } from '../../core/models/models';
import { EmployeeService, LeaveRequestService } from '../../core/services/api.services';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

/** Route-parameter page: /employees/:id  (profile + leave balance + leave history). */
@Component({
  selector: 'app-employee-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, FormsModule, StatusBadgeComponent],
  template: `
    @if (employee; as e) {
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="h4 mb-0">{{ e.fullName }} <small class="text-muted">({{ e.employeeCode }})</small></h2>
        <div>
          <a class="btn btn-outline-primary me-2" [routerLink]="['/employees', e.id, 'edit']">Edit</a>
          <a class="btn btn-outline-secondary" routerLink="/employees">Back</a>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-4">
          <div class="card"><div class="card-body">
            <dl class="row mb-0">
              <dt class="col-5">Status</dt><dd class="col-7"><app-status-badge [value]="e.status"></app-status-badge></dd>
              <dt class="col-5">Department</dt>
              <dd class="col-7"><a [routerLink]="['/departments', e.departmentId]">{{ e.departmentName }}</a></dd>
              <dt class="col-5">Designation</dt><dd class="col-7">{{ e.designation }}</dd>
              <dt class="col-5">Email</dt><dd class="col-7 text-break">{{ e.email }}</dd>
              <dt class="col-5">Phone</dt><dd class="col-7">{{ e.phone || '-' }}</dd>
              <dt class="col-5">Joined</dt><dd class="col-7">{{ e.joiningDate | date: 'dd MMM yyyy' }}</dd>
            </dl>
            <hr>
            <a class="btn btn-sm btn-outline-primary w-100 mb-2" routerLink="/attendance/monthly"
               [queryParams]="{ employeeId: e.id }">Monthly attendance</a>
            <a class="btn btn-sm btn-primary w-100" routerLink="/leave-requests/new"
               [queryParams]="{ employeeId: e.id }">Apply for leave</a>
          </div></div>
        </div>

        <div class="col-lg-8">
          <div class="card mb-3"><div class="card-body">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <h3 class="h6 mb-0">Leave balance</h3>
              <select class="form-select form-select-sm w-auto" [ngModel]="year" (ngModelChange)="changeYear($event)">
                @for (y of years; track y) {
                  <option [ngValue]="y">{{ y }}</option>
                }
              </select>
            </div>
            <table class="table table-sm align-middle mb-0">
              <thead><tr><th>Leave type</th><th class="text-end">Quota</th><th class="text-end">Used</th>
                <th class="text-end">Pending</th><th class="text-end">Remaining</th></tr></thead>
              <tbody>
                @for (b of balances; track b.leaveTypeId) {
                  <tr>
                    <td>{{ b.leaveName }}</td>
                    <td class="text-end">{{ b.annualQuota }}</td>
                    <td class="text-end">{{ b.used }}</td>
                    <td class="text-end">{{ b.pending }}</td>
                    <td class="text-end fw-bold" [class.text-danger]="b.remaining <= 0">{{ b.remaining }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div></div>

          <div class="card"><div class="card-body">
            <h3 class="h6">Leave history</h3>
            @if (history.length === 0) {
              <p class="text-muted mb-0">No leave requests yet.</p>
            } @else {
              <table class="table table-sm align-middle mb-0">
                <thead><tr><th>Type</th><th>From</th><th>To</th><th class="text-end">Days</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  @for (r of history; track r.id) {
                    <tr>
                      <td>{{ r.leaveTypeName }}</td>
                      <td>{{ r.fromDate | date: 'dd MMM yyyy' }}</td>
                      <td>{{ r.toDate | date: 'dd MMM yyyy' }}</td>
                      <td class="text-end">{{ r.totalDays }}</td>
                      <td><app-status-badge [value]="r.status"></app-status-badge></td>
                      <td class="text-end"><a [routerLink]="['/leave-requests', r.id]">Open</a></td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div></div>
        </div>
      </div>
    } @else {
      <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
    }
  `
})
export class EmployeeDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly employees = inject(EmployeeService);
  private readonly leaveRequests = inject(LeaveRequestService);

  employee: Employee | null = null;
  balances: LeaveBalance[] = [];
  history: LeaveRequest[] = [];
  year = new Date().getFullYear();
  years = [this.year - 1, this.year, this.year + 1];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.employees.get(id).subscribe({
      next: (e) => {
        this.employee = e;
        this.loadBalances();
        this.leaveRequests.list({ employeeId: id }).subscribe((list) => (this.history = list));
      },
      error: () => this.router.navigate(['/employees'])
    });
  }

  changeYear(year: number): void {
    this.year = year;
    this.loadBalances();
  }

  private loadBalances(): void {
    if (this.employee) {
      this.employees.leaveBalance(this.employee.id, this.year).subscribe((b) => (this.balances = b));
    }
  }
}
