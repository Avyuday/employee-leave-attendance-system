import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Department, Employee } from '../../core/models/models';
import { DepartmentService, EmployeeService } from '../../core/services/api.services';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [RouterLink, FormsModule, StatusBadgeComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="h4 mb-0">Employees</h2>
      <a class="btn btn-primary" routerLink="/employees/new">+ Add employee</a>
    </div>

    <div class="row g-2 mb-3">
      <div class="col-md-4">
        <input class="form-control" placeholder="Search by name, code or email" [(ngModel)]="q"
               (keyup.enter)="load()">
      </div>
      <div class="col-md-3">
        <select class="form-select" [ngModel]="departmentId" (ngModelChange)="departmentId = $event; load()">
          <option value="">All departments</option>
          @for (d of departments; track d.id) {
            <option [value]="d.id">{{ d.departmentName }}</option>
          }
        </select>
      </div>
      <div class="col-md-3">
        <select class="form-select" [ngModel]="status" (ngModelChange)="status = $event; load()">
          <option value="">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
      </div>
      <div class="col-md-2">
        <button class="btn btn-outline-primary w-100" (click)="load()">Search</button>
      </div>
    </div>

    <div class="card">
      @if (loading) {
        <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
      } @else if (items.length === 0) {
        <div class="text-center text-muted p-5">No employees found.</div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Code</th><th>Name</th><th>Email</th><th>Department</th><th>Designation</th>
                <th>Status</th><th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (e of items; track e.id) {
                <tr>
                  <td><strong>{{ e.employeeCode }}</strong></td>
                  <td>{{ e.fullName }}</td>
                  <td>{{ e.email }}</td>
                  <td>{{ e.departmentName }}</td>
                  <td>{{ e.designation }}</td>
                  <td><app-status-badge [value]="e.status"></app-status-badge></td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/employees', e.id]">View</a>
                    <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/employees', e.id, 'edit']">Edit</a>
                    <button class="btn btn-sm btn-outline-warning me-1" (click)="toggleStatus(e)">
                      {{ e.status === 'ACTIVE' ? 'Deactivate' : 'Activate' }}
                    </button>
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(e)">Delete</button>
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
export class EmployeeListComponent implements OnInit {
  private readonly service = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  items: Employee[] = [];
  departments: Department[] = [];
  loading = false;
  q = '';
  departmentId = '';
  status = '';

  ngOnInit(): void {
    this.departmentService.list().subscribe((list) => (this.departments = list));
    this.load();
  }

  load(): void {
    this.loading = true;
    this.service.list({ q: this.q.trim(), departmentId: this.departmentId, status: this.status }).subscribe({
      next: (data) => { this.items = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  toggleStatus(e: Employee): void {
    this.service.update(e.id, {
      employeeCode: e.employeeCode,
      firstName: e.firstName,
      lastName: e.lastName,
      email: e.email,
      phone: e.phone,
      designation: e.designation,
      joiningDate: e.joiningDate,
      departmentId: e.departmentId,
      status: e.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    }).subscribe({
      next: () => {
        this.notify.success(`${e.fullName} is now ${e.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'}`);
        this.load();
      }
    });
  }

  async remove(e: Employee): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete employee',
      message: `Delete ${e.fullName}? Employees with leave or attendance history cannot be deleted - deactivate them instead.`,
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) {
      return;
    }
    this.service.delete(e.id).subscribe({
      next: () => { this.notify.success('Employee deleted'); this.load(); }
    });
  }
}
