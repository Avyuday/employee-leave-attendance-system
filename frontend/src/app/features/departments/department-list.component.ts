import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Department } from '../../core/models/models';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { DepartmentService } from '../../core/services/api.services';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-department-list',
  standalone: true,
  imports: [RouterLink, FormsModule, StatusBadgeComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="h4 mb-0">Departments</h2>
      <a class="btn btn-primary" routerLink="/departments/new">+ Add department</a>
    </div>

    <div class="row g-2 mb-3">
      <div class="col-md-5">
        <input class="form-control" placeholder="Search by name, code or location" [(ngModel)]="q"
               (keyup.enter)="load()">
      </div>
      <div class="col-md-3">
        <select class="form-select" [ngModel]="active" (ngModelChange)="active = $event; load()">
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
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
        <div class="text-center text-muted p-5">No departments found.</div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr>
                <th>Code</th><th>Name</th><th>Location</th><th class="text-center">Employees</th>
                <th>Status</th><th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (d of items; track d.id) {
                <tr>
                  <td><strong>{{ d.departmentCode }}</strong></td>
                  <td>{{ d.departmentName }}</td>
                  <td>{{ d.location }}</td>
                  <td class="text-center">{{ d.employeeCount }}</td>
                  <td><app-status-badge [value]="d.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/departments', d.id]">View</a>
                    <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/departments', d.id, 'edit']">Edit</a>
                    <button class="btn btn-sm btn-outline-warning me-1" (click)="toggleActive(d)">
                      {{ d.active ? 'Deactivate' : 'Activate' }}
                    </button>
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(d)">Delete</button>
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
export class DepartmentListComponent implements OnInit {
  private readonly service = inject(DepartmentService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  items: Department[] = [];
  loading = false;
  q = '';
  active = '';

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.service.list({ q: this.q.trim(), active: this.active }).subscribe({
      next: (data) => { this.items = data; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  toggleActive(d: Department): void {
    this.service.update(d.id, {
      departmentCode: d.departmentCode,
      departmentName: d.departmentName,
      location: d.location,
      active: !d.active
    }).subscribe({
      next: () => {
        this.notify.success(`Department ${d.active ? 'deactivated' : 'activated'}`);
        this.load();
      }
    });
  }

  async remove(d: Department): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete department',
      message: `Delete "${d.departmentName}"? This only works when it has no employees.`,
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) {
      return;
    }
    this.service.delete(d.id).subscribe({
      next: () => { this.notify.success('Department deleted'); this.load(); }
    });
  }
}
