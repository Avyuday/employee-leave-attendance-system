import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Dashboard } from '../../core/models/models';
import { ReportService } from '../../core/services/api.services';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

interface Bar {
  label: string;
  count: number;
  pct: number;
  color: string;
}

const COLORS: Record<string, string> = {
  PRESENT: '#198754', WORK_FROM_HOME: '#0dcaf0', HALF_DAY: '#ffc107', ABSENT: '#dc3545', ON_LEAVE: '#6c757d',
  PENDING: '#ffc107', APPROVED: '#198754', REJECTED: '#dc3545', CANCELLED: '#6c757d'
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent],
  template: `
    <h2 class="h4 mb-3">HR dashboard</h2>

    @if (data; as d) {
      <div class="row g-3 mb-4">
        <div class="col-6 col-lg-3">
          <div class="card stat-card"><div class="card-body">
            <div class="label">Headcount (active)</div>
            <div class="value">{{ d.activeEmployees }}</div>
            <small class="text-muted">{{ d.totalEmployees }} total, {{ d.totalDepartments }} departments</small>
          </div></div>
        </div>
        <div class="col-6 col-lg-3">
          <a class="text-decoration-none text-reset" routerLink="/leave-requests" [queryParams]="{ status: 'PENDING' }">
            <div class="card stat-card"><div class="card-body">
              <div class="label">Pending leave requests</div>
              <div class="value text-warning">{{ d.pendingLeaveRequests }}</div>
              <small class="text-muted">Click to open the review queue</small>
            </div></div>
          </a>
        </div>
        <div class="col-6 col-lg-3">
          <div class="card stat-card"><div class="card-body">
            <div class="label">Present today</div>
            <div class="value text-success">{{ d.presentToday }}</div>
            <small class="text-muted">Present, WFH and half-day</small>
          </div></div>
        </div>
        <div class="col-6 col-lg-3">
          <div class="card stat-card"><div class="card-body">
            <div class="label">On approved leave today</div>
            <div class="value">{{ d.employeesOnLeaveToday }}</div>
            <small class="text-muted">From approved requests</small>
          </div></div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-6">
          <div class="card h-100"><div class="card-body">
            <h3 class="h6 mb-3">Attendance this month (records by status)</h3>
            @for (b of attendanceBars; track b.label) {
              <div class="mb-2">
                <div class="d-flex justify-content-between small">
                  <span>{{ b.label.replace('_', ' ') }}</span><strong>{{ b.count }}</strong>
                </div>
                <div class="bar-track"><div class="bar-fill" [style.width.%]="b.pct" [style.background]="b.color"></div></div>
              </div>
            }
          </div></div>
        </div>
        <div class="col-lg-6">
          <div class="card h-100"><div class="card-body">
            <h3 class="h6 mb-3">Leave requests by status</h3>
            @for (b of leaveBars; track b.label) {
              <div class="mb-2">
                <div class="d-flex justify-content-between small">
                  <span>{{ b.label }}</span><strong>{{ b.count }}</strong>
                </div>
                <div class="bar-track"><div class="bar-fill" [style.width.%]="b.pct" [style.background]="b.color"></div></div>
              </div>
            }
          </div></div>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-6">
          <div class="card h-100"><div class="card-body">
            <div class="d-flex justify-content-between"><h3 class="h6">Pending requests (oldest first)</h3>
              <a routerLink="/leave-requests" [queryParams]="{ status: 'PENDING' }">View all</a></div>
            @if (d.pendingQueue.length === 0) {
              <p class="text-muted mb-0">Nothing waiting for review.</p>
            } @else {
              <table class="table table-sm align-middle mb-0">
                <thead><tr><th>Employee</th><th>Type</th><th>From</th><th class="text-end">Days</th><th></th></tr></thead>
                <tbody>
                  @for (r of d.pendingQueue; track r.id) {
                    <tr>
                      <td>{{ r.employeeName }}</td><td>{{ r.leaveTypeName }}</td>
                      <td>{{ r.fromDate | date: 'dd MMM' }}</td><td class="text-end">{{ r.totalDays }}</td>
                      <td class="text-end"><a [routerLink]="['/leave-requests', r.id]">Review</a></td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div></div>
        </div>
        <div class="col-lg-6">
          <div class="card h-100"><div class="card-body">
            <h3 class="h6">Upcoming approved leave</h3>
            @if (d.upcomingLeaves.length === 0) {
              <p class="text-muted mb-0">No upcoming approved leave.</p>
            } @else {
              <table class="table table-sm align-middle mb-0">
                <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Status</th></tr></thead>
                <tbody>
                  @for (r of d.upcomingLeaves; track r.id) {
                    <tr>
                      <td>{{ r.employeeName }}</td><td>{{ r.leaveTypeName }}</td>
                      <td>{{ r.fromDate | date: 'dd MMM' }}</td><td>{{ r.toDate | date: 'dd MMM' }}</td>
                      <td><app-status-badge [value]="r.status"></app-status-badge></td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div></div>
        </div>
      </div>
    } @else if (loading) {
      <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly reports = inject(ReportService);

  data: Dashboard | null = null;
  loading = true;
  attendanceBars: Bar[] = [];
  leaveBars: Bar[] = [];

  ngOnInit(): void {
    this.reports.dashboard().subscribe({
      next: (d) => {
        this.data = d;
        this.attendanceBars = this.toBars(d.attendanceThisMonth);
        this.leaveBars = this.toBars(d.leaveRequestsByStatus);
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  private toBars(source: Record<string, number>): Bar[] {
    const keys = Object.keys(source);
    const max = Math.max(1, ...keys.map((k) => source[k]));
    return keys.map((k) => ({
      label: k,
      count: source[k],
      pct: Math.round((source[k] / max) * 100),
      color: COLORS[k] ?? '#0d6efd'
    }));
  }
}
