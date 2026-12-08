import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LeaveRequest, LeaveStatus } from '../../core/models/models';
import { LeaveRequestService } from '../../core/services/api.services';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { applyServerErrors } from '../../core/utils/form-utils';
import { FieldErrorComponent } from '../../shared/field-error.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

/** Route-parameter page: /leave-requests/:id  - details plus the approve / reject / cancel workflow. */
@Component({
  selector: 'app-leave-request-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, ReactiveFormsModule, FieldErrorComponent, StatusBadgeComponent],
  template: `
    @if (request; as r) {
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="h4 mb-0">Leave request #{{ r.id }} <app-status-badge [value]="r.status"></app-status-badge></h2>
        <div>
          @if (r.status === 'PENDING') {
            <a class="btn btn-outline-primary me-2" [routerLink]="['/leave-requests', r.id, 'edit']">Edit</a>
          }
          <a class="btn btn-outline-secondary" routerLink="/leave-requests">Back</a>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-7">
          <div class="card"><div class="card-body">
            <dl class="row mb-0">
              <dt class="col-sm-4">Employee</dt>
              <dd class="col-sm-8"><a [routerLink]="['/employees', r.employeeId]">{{ r.employeeName }}</a>
                <small class="text-muted"> ({{ r.employeeCode }})</small></dd>
              <dt class="col-sm-4">Leave type</dt><dd class="col-sm-8">{{ r.leaveTypeName }}</dd>
              <dt class="col-sm-4">From</dt><dd class="col-sm-8">{{ r.fromDate | date: 'EEE, dd MMM yyyy' }}</dd>
              <dt class="col-sm-4">To</dt><dd class="col-sm-8">{{ r.toDate | date: 'EEE, dd MMM yyyy' }}</dd>
              <dt class="col-sm-4">Working days</dt><dd class="col-sm-8">{{ r.totalDays }}</dd>
              <dt class="col-sm-4">Reason</dt><dd class="col-sm-8">{{ r.reason }}</dd>
              <dt class="col-sm-4">Reviewed by</dt><dd class="col-sm-8">{{ r.reviewedBy || '-' }}</dd>
              <dt class="col-sm-4">Review remarks</dt><dd class="col-sm-8 mb-0">{{ r.reviewRemarks || '-' }}</dd>
            </dl>
          </div></div>
        </div>

        <div class="col-lg-5">
          <div class="card"><div class="card-body">
            <h3 class="h6">Review / status update</h3>
            @if (r.status === 'PENDING' || r.status === 'APPROVED') {
              <form [formGroup]="reviewForm" novalidate>
                <div class="mb-2">
                  <label class="form-label" for="reviewedBy">Reviewer name
                    {{ r.status === 'PENDING' ? '(required to approve / reject)' : '' }}</label>
                  <input id="reviewedBy" class="form-control" formControlName="reviewedBy"
                         [class.is-invalid]="bad('reviewedBy')" placeholder="e.g. Anita Rao">
                  <app-field-error [control]="reviewForm.get('reviewedBy')" label="Reviewer name"></app-field-error>
                </div>
                <div class="mb-3">
                  <label class="form-label" for="reviewRemarks">Remarks (required to reject)</label>
                  <textarea id="reviewRemarks" rows="2" class="form-control" formControlName="reviewRemarks"
                            [class.is-invalid]="bad('reviewRemarks')"></textarea>
                  <app-field-error [control]="reviewForm.get('reviewRemarks')" label="Remarks"></app-field-error>
                </div>
                <div class="d-flex flex-wrap gap-2">
                  @if (r.status === 'PENDING') {
                    <button type="button" class="btn btn-success" [disabled]="saving"
                            (click)="apply('APPROVED')">Approve</button>
                    <button type="button" class="btn btn-danger" [disabled]="saving"
                            (click)="apply('REJECTED')">Reject</button>
                  }
                  <button type="button" class="btn btn-outline-secondary" [disabled]="saving"
                          (click)="apply('CANCELLED')">Cancel request</button>
                </div>
              </form>
            } @else {
              <p class="text-muted mb-0">This request is {{ r.status }} and can no longer change status.</p>
            }
            <hr>
            <button type="button" class="btn btn-sm btn-outline-danger" (click)="remove()"
                    [disabled]="r.status === 'APPROVED'">Delete request</button>
            @if (r.status === 'APPROVED') {
              <small class="text-muted d-block mt-1">Approved requests cannot be deleted - cancel them instead.</small>
            }
          </div></div>
        </div>
      </div>
    } @else {
      <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
    }
  `
})
export class LeaveRequestDetailComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(LeaveRequestService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmService);

  request: LeaveRequest | null = null;
  saving = false;

  reviewForm = this.fb.nonNullable.group({
    reviewedBy: ['', [Validators.maxLength(100)]],
    reviewRemarks: ['', [Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.get(id).subscribe({
      next: (r) => (this.request = r),
      error: () => this.router.navigate(['/leave-requests'])
    });
  }

  bad(name: string): boolean {
    const c = this.reviewForm.get(name);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  async apply(target: LeaveStatus): Promise<void> {
    if (!this.request) {
      return;
    }
    const by = this.reviewForm.controls.reviewedBy;
    const remarks = this.reviewForm.controls.reviewRemarks;
    const needsReviewer = target === 'APPROVED' || target === 'REJECTED';
    by.setValidators(needsReviewer ? [Validators.required, Validators.maxLength(100)] : [Validators.maxLength(100)]);
    remarks.setValidators(target === 'REJECTED'
      ? [Validators.required, Validators.maxLength(255)] : [Validators.maxLength(255)]);
    by.updateValueAndValidity();
    remarks.updateValueAndValidity();
    if (this.reviewForm.invalid) {
      this.reviewForm.markAllAsTouched();
      return;
    }

    const ok = await this.confirm.ask({
      title: 'Update leave request',
      message: `Change status of request #${this.request.id} to ${target}?`,
      confirmText: target === 'APPROVED' ? 'Approve' : target === 'REJECTED' ? 'Reject' : 'Cancel request',
      danger: target !== 'APPROVED'
    });
    if (!ok) {
      return;
    }

    const v = this.reviewForm.getRawValue();
    this.saving = true;
    this.service.updateStatus(this.request.id, {
      status: target,
      reviewedBy: v.reviewedBy ? v.reviewedBy : null,
      reviewRemarks: v.reviewRemarks ? v.reviewRemarks : null
    }).subscribe({
      next: (updated) => {
        this.request = updated;
        this.saving = false;
        this.reviewForm.reset({ reviewedBy: '', reviewRemarks: '' });
        this.notify.success(`Request #${updated.id} is now ${updated.status}`);
      },
      error: (err) => {
        this.saving = false;
        applyServerErrors(this.reviewForm, err);
      }
    });
  }

  async remove(): Promise<void> {
    if (!this.request) {
      return;
    }
    const ok = await this.confirm.ask({
      title: 'Delete leave request',
      message: `Permanently delete request #${this.request.id}?`,
      confirmText: 'Delete',
      danger: true
    });
    if (!ok) {
      return;
    }
    this.service.delete(this.request.id).subscribe({
      next: () => {
        this.notify.success('Leave request deleted');
        this.router.navigate(['/leave-requests']);
      }
    });
  }
}
