import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Employee, LeaveBalance, LeaveRequestPayload, LeaveType } from '../../core/models/models';
import { EmployeeService, LeaveRequestService, LeaveTypeService } from '../../core/services/api.services';
import { NotificationService } from '../../core/services/notification.service';
import { FormBase, applyServerErrors } from '../../core/utils/form-utils';
import { dateOnOrAfter, workingDays } from '../../core/utils/validators';
import { FieldErrorComponent } from '../../shared/field-error.component';

@Component({
  selector: 'app-leave-request-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  template: `
    <h2 class="h4 mb-3">{{ id ? 'Edit leave request #' + id : 'New leave request' }}</h2>
    <div class="row g-3">
      <div class="col-lg-8">
        <div class="card"><div class="card-body">
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label" for="employeeId">Employee *</label>
                <select id="employeeId" class="form-select" formControlName="employeeId"
                        [class.is-invalid]="isInvalid('employeeId')">
                  <option [ngValue]="null">-- select employee --</option>
                  @for (e of employees; track e.id) {
                    <option [ngValue]="e.id" [disabled]="e.status !== 'ACTIVE'">
                      {{ e.employeeCode }} - {{ e.fullName }}{{ e.status === 'ACTIVE' ? '' : ' (inactive)' }}
                    </option>
                  }
                </select>
                <app-field-error [control]="form.get('employeeId')" label="Employee"></app-field-error>
              </div>
              <div class="col-md-6">
                <label class="form-label" for="leaveTypeId">Leave type *</label>
                <select id="leaveTypeId" class="form-select" formControlName="leaveTypeId"
                        [class.is-invalid]="isInvalid('leaveTypeId')">
                  <option [ngValue]="null">-- select leave type --</option>
                  @for (t of leaveTypes; track t.id) {
                    <option [ngValue]="t.id" [disabled]="!t.active">{{ t.leaveName }}{{ t.active ? '' : ' (inactive)' }}</option>
                  }
                </select>
                <app-field-error [control]="form.get('leaveTypeId')" label="Leave type"></app-field-error>
              </div>
              <div class="col-md-6">
                <label class="form-label" for="fromDate">From date *</label>
                <input id="fromDate" type="date" class="form-control" formControlName="fromDate"
                       [class.is-invalid]="isInvalid('fromDate')">
                <app-field-error [control]="form.get('fromDate')" label="From date"></app-field-error>
              </div>
              <div class="col-md-6">
                <label class="form-label" for="toDate">To date *</label>
                <input id="toDate" type="date" class="form-control" formControlName="toDate"
                       [class.is-invalid]="isInvalid('toDate')">
                <app-field-error [control]="form.get('toDate')" label="To date"></app-field-error>
              </div>
              <div class="col-12">
                <label class="form-label" for="reason">Reason *</label>
                <textarea id="reason" rows="3" class="form-control" formControlName="reason"
                          [class.is-invalid]="isInvalid('reason')"></textarea>
                <app-field-error [control]="form.get('reason')" label="Reason"></app-field-error>
              </div>
            </div>
            <div class="mt-4 d-flex gap-2">
              <button class="btn btn-primary" type="submit" [disabled]="saving">
                {{ saving ? 'Saving...' : (id ? 'Save changes' : 'Submit request') }}
              </button>
              <a class="btn btn-outline-secondary" routerLink="/leave-requests">Cancel</a>
            </div>
          </form>
        </div></div>
      </div>

      <div class="col-lg-4">
        <div class="card"><div class="card-body">
          <h3 class="h6">Live preview</h3>
          <p class="mb-1">Working days requested (Mon-Fri):
            <strong>{{ days }}</strong></p>
          @if (selectedBalance; as b) {
            <p class="mb-1">{{ b.leaveName }} quota: <strong>{{ b.annualQuota }}</strong></p>
            <p class="mb-1">Used: {{ b.used }} | Pending: {{ b.pending }}</p>
            <p class="mb-0" [class.text-danger]="remainingAfter(b) < 0">
              Remaining after this request: <strong>{{ remainingAfter(b) }}</strong>
            </p>
            @if (id) {
              <small class="text-muted">Balance already includes this pending request.</small>
            }
          } @else {
            <p class="text-muted mb-0">Pick an employee, leave type and date to see the balance.</p>
          }
        </div></div>
      </div>
    </div>
  `
})
export class LeaveRequestFormComponent extends FormBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(LeaveRequestService);
  private readonly employeeService = inject(EmployeeService);
  private readonly leaveTypeService = inject(LeaveTypeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  id: number | null = null;
  employees: Employee[] = [];
  leaveTypes: LeaveType[] = [];
  balances: LeaveBalance[] = [];
  days = 0;
  private balanceKey = '';

  form = this.fb.nonNullable.group({
    employeeId: [null as number | null, [Validators.required]],
    leaveTypeId: [null as number | null, [Validators.required]],
    fromDate: ['', [Validators.required]],
    toDate: ['', [Validators.required, dateOnOrAfter('fromDate')]],
    reason: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]]
  });

  get selectedBalance(): LeaveBalance | null {
    const typeId = this.form.controls.leaveTypeId.value;
    return typeId ? this.balances.find((b) => b.leaveTypeId === typeId) ?? null : null;
  }

  /** When editing, the pending request is already counted in the balance. */
  remainingAfter(b: LeaveBalance): number {
    return b.remaining - (this.id ? 0 : this.days);
  }

  ngOnInit(): void {
    this.employeeService.list().subscribe((list) => (this.employees = list));
    this.leaveTypeService.list().subscribe((list) => (this.leaveTypes = list));

    this.form.valueChanges.subscribe(() => this.refreshPreview());
    this.form.controls.fromDate.valueChanges.subscribe(() => this.form.controls.toDate.updateValueAndValidity());

    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.service.get(this.id).subscribe({
        next: (r) => {
          if (r.status !== 'PENDING') {
            this.notify.warn('Only PENDING requests can be edited.');
            this.router.navigate(['/leave-requests', r.id]);
            return;
          }
          this.form.patchValue({
            employeeId: r.employeeId,
            leaveTypeId: r.leaveTypeId,
            fromDate: r.fromDate,
            toDate: r.toDate,
            reason: r.reason
          });
        },
        error: () => this.router.navigate(['/leave-requests'])
      });
    } else {
      const preselected = this.route.snapshot.queryParamMap.get('employeeId');
      if (preselected) {
        this.form.patchValue({ employeeId: Number(preselected) });
      }
    }
  }

  private refreshPreview(): void {
    const v = this.form.getRawValue();
    this.days = workingDays(v.fromDate, v.toDate);
    if (v.employeeId && v.fromDate) {
      const year = Number(v.fromDate.slice(0, 4));
      const key = `${v.employeeId}-${year}`;
      if (year > 1999 && key !== this.balanceKey) {
        this.balanceKey = key;
        this.employeeService.leaveBalance(v.employeeId, year).subscribe((b) => (this.balances = b));
      }
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: LeaveRequestPayload = {
      employeeId: v.employeeId as number,
      leaveTypeId: v.leaveTypeId as number,
      fromDate: v.fromDate,
      toDate: v.toDate,
      reason: v.reason
    };
    this.saving = true;
    const call = this.id ? this.service.update(this.id, body) : this.service.create(body);
    call.subscribe({
      next: (saved) => {
        this.notify.success(this.id ? 'Leave request updated' : 'Leave request submitted (status: PENDING)');
        this.router.navigate(['/leave-requests', saved.id]);
      },
      error: (err) => {
        this.saving = false;
        applyServerErrors(this.form, err);
      }
    });
  }
}
