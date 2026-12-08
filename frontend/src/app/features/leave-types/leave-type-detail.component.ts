import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LeaveRequest, LeaveType } from '../../core/models/models';
import { LeaveRequestService, LeaveTypeService } from '../../core/services/api.services';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

/** Route-parameter page: /leave-types/:id */
@Component({
  selector: 'app-leave-type-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent],
  template: `
    @if (leaveType; as t) {
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="h4 mb-0">{{ t.leaveName }} <small class="text-muted">({{ t.leaveCode }})</small></h2>
        <div>
          <a class="btn btn-outline-primary me-2" [routerLink]="['/leave-types', t.id, 'edit']">Edit</a>
          <a class="btn btn-outline-secondary" routerLink="/leave-types">Back</a>
        </div>
      </div>
      <div class="row g-3">
        <div class="col-lg-4">
          <div class="card"><div class="card-body">
            <dl class="row mb-0">
              <dt class="col-6">Status</dt>
              <dd class="col-6"><app-status-badge [value]="t.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></dd>
              <dt class="col-6">Annual quota</dt><dd class="col-6">{{ t.annualQuota }} days</dd>
              <dt class="col-12">Description</dt><dd class="col-12 mb-0">{{ t.description || '-' }}</dd>
            </dl>
          </div></div>
        </div>
        <div class="col-lg-8">
          <div class="card"><div class="card-body">
            <h3 class="h6">Requests using this leave type</h3>
            @if (requests.length === 0) {
              <p class="text-muted mb-0">No requests yet - this leave type can be deleted.</p>
            } @else {
              <table class="table table-sm align-middle mb-0">
                <thead><tr><th>Employee</th><th>From</th><th>To</th><th class="text-end">Days</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  @for (r of requests; track r.id) {
                    <tr>
                      <td>{{ r.employeeName }}</td>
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
export class LeaveTypeDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(LeaveTypeService);
  private readonly leaveRequests = inject(LeaveRequestService);

  leaveType: LeaveType | null = null;
  requests: LeaveRequest[] = [];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.get(id).subscribe({
      next: (t) => {
        this.leaveType = t;
        this.leaveRequests.list({ leaveTypeId: id }).subscribe((list) => (this.requests = list));
      },
      error: () => this.router.navigate(['/leave-types'])
    });
  }
}
