import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LeaveType } from '../../core/models/models';
import { LeaveTypeService } from '../../core/services/api.services';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

@Component({
  selector: 'app-leave-type-list',
  standalone: true,
  imports: [RouterLink, FormsModule, StatusBadgeComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="h4 mb-0">Leave types</h2>
      <a class="btn btn-primary" routerLink="/leave-types/new">+ Add leave type</a>
    </div>

    <div class="row g-2 mb-3">
      <div class="col-md-5">
        <input class="form-control" placeholder="Search by name or code" [(ngModel)]="q" (keyup.enter)="load()">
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
        <div class="text-center text-muted p-5">No leave types found.</div>
      } @else {
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light">
              <tr><th>Code</th><th>Name</th><th class="text-end">Annual quota (days)</th><th>Status</th>
                <th class="text-end">Actions</th></tr>
            </thead>
            <tbody>
              @for (t of items; track t.id) {
                <tr>
                  <td><strong>{{ t.leaveCode }}</strong></td>
                  <td>{{ t.leaveName }}</td>
                  <td class="text-end">{{ t.annualQuota }}</td>
                  <td><app-status-badge [value]="t.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></td>
                  <td class="text-end text-nowrap">
                    <a class="btn btn-sm btn-outline-secondary me-1" [routerLink]="['/leave-types', t.id]">View</a>
                    <a class="btn btn-sm btn-outline-primary me-1" [routerLink]="['/leave-types', t.id, 'edit']">Edit</a>
                    <button class="btn btn-sm btn-outline-warning me-1" (click)="toggleActive(t)">
                      {{ t.active ? 'Deactivate' : 'Activate' }}
                    </button>
                    <button class="btn btn-sm btn-outline-danger" (click)="remove(t)">Delete</button>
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
export class LeaveTypeListComponent implements OnInit {
  private readonly service = inject(LeaveTypeService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  items: LeaveType[] = [];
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

  toggleActive(t: LeaveType): void {
    this.service.update(t.id, {
      leaveCode: t.leaveCode,
      leaveName: t.leaveName,
      annualQuota: t.annualQuota,
      description: t.description,
      active: !t.active
    }).subscribe({
      next: () => {
        this.notify.success(`Leave type ${t.active ? 'deactivated' : 'activated'}`);
        this.load();
      }
    });
  }

  async remove(t: LeaveType): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete leave type',
      message: `Delete "${t.leaveName}"? Leave types already used by requests cannot be deleted - deactivate them instead.`,
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) {
      return;
    }
    this.service.delete(t.id).subscribe({
      next: () => { this.notify.success('Leave type deleted'); this.load(); }
    });
  }
}
