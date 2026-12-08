import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ATTENDANCE_STATUSES, AttendancePayload, AttendanceStatus, Employee } from '../../core/models/models';
import { AttendanceService, EmployeeService } from '../../core/services/api.services';
import { NotificationService } from '../../core/services/notification.service';
import { FormBase, applyServerErrors } from '../../core/utils/form-utils';
import { notFutureDate, timeAfter, todayIso } from '../../core/utils/validators';
import { FieldErrorComponent } from '../../shared/field-error.component';

@Component({
  selector: 'app-attendance-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  template: `
    <h2 class="h4 mb-3">{{ id ? 'Correct attendance record' : 'Mark attendance' }}</h2>
    <div class="card"><div class="card-body">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="employeeId">Employee *</label>
            <select id="employeeId" class="form-select" formControlName="employeeId"
                    [class.is-invalid]="isInvalid('employeeId')">
              <option [ngValue]="null">-- select employee --</option>
              @for (e of employees; track e.id) {
                <option [ngValue]="e.id" [disabled]="e.status !== 'ACTIVE' && !id">
                  {{ e.employeeCode }} - {{ e.fullName }}{{ e.status === 'ACTIVE' ? '' : ' (inactive)' }}
                </option>
              }
            </select>
            <app-field-error [control]="form.get('employeeId')" label="Employee"></app-field-error>
          </div>
          <div class="col-md-3">
            <label class="form-label" for="attendanceDate">Date *</label>
            <input id="attendanceDate" type="date" class="form-control" formControlName="attendanceDate"
                   [max]="today" [class.is-invalid]="isInvalid('attendanceDate')">
            <app-field-error [control]="form.get('attendanceDate')" label="Date"></app-field-error>
          </div>
          <div class="col-md-3">
            <label class="form-label" for="attendanceStatus">Status *</label>
            <select id="attendanceStatus" class="form-select" formControlName="attendanceStatus"
                    [class.is-invalid]="isInvalid('attendanceStatus')">
              @for (s of statuses; track s) {
                <option [value]="s">{{ s.replace('_', ' ') }}</option>
              }
            </select>
            <app-field-error [control]="form.get('attendanceStatus')" label="Status"></app-field-error>
          </div>
          <div class="col-md-3">
            <label class="form-label" for="checkIn">Check-in</label>
            <input id="checkIn" type="time" class="form-control" formControlName="checkIn"
                   [class.is-invalid]="isInvalid('checkIn')">
            <app-field-error [control]="form.get('checkIn')" label="Check-in"></app-field-error>
          </div>
          <div class="col-md-3">
            <label class="form-label" for="checkOut">Check-out</label>
            <input id="checkOut" type="time" class="form-control" formControlName="checkOut"
                   [class.is-invalid]="isInvalid('checkOut')">
            <app-field-error [control]="form.get('checkOut')" label="Check-out"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="remarks">Remarks</label>
            <input id="remarks" class="form-control" formControlName="remarks"
                   [class.is-invalid]="isInvalid('remarks')">
            <app-field-error [control]="form.get('remarks')" label="Remarks"></app-field-error>
          </div>
        </div>
        <p class="text-muted small mt-3 mb-0">
          One record per employee per day. ABSENT and ON LEAVE records have no times; ON LEAVE needs an approved
          leave request for that date.
        </p>
        <div class="mt-4 d-flex gap-2">
          <button class="btn btn-primary" type="submit" [disabled]="saving">
            {{ saving ? 'Saving...' : 'Save' }}
          </button>
          <a class="btn btn-outline-secondary" routerLink="/attendance">Cancel</a>
        </div>
      </form>
    </div></div>
  `
})
export class AttendanceFormComponent extends FormBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(AttendanceService);
  private readonly employeeService = inject(EmployeeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  id: number | null = null;
  employees: Employee[] = [];
  readonly statuses = ATTENDANCE_STATUSES;
  readonly today = todayIso();

  form = this.fb.nonNullable.group({
    employeeId: [null as number | null, [Validators.required]],
    attendanceDate: [todayIso(), [Validators.required, notFutureDate]],
    attendanceStatus: ['PRESENT' as AttendanceStatus, [Validators.required]],
    checkIn: [''],
    checkOut: ['', [timeAfter('checkIn')]],
    remarks: ['', [Validators.maxLength(255)]]
  });

  ngOnInit(): void {
    this.employeeService.list().subscribe((list) => (this.employees = list));

    // re-validate check-out when check-in changes
    this.form.controls.checkIn.valueChanges.subscribe(() => this.form.controls.checkOut.updateValueAndValidity());

    // ABSENT / ON_LEAVE records have no times
    this.form.controls.attendanceStatus.valueChanges.subscribe((s) => this.applyStatus(s));

    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.service.get(this.id).subscribe({
        next: (a) => {
          this.form.patchValue({
            employeeId: a.employeeId,
            attendanceDate: a.attendanceDate,
            attendanceStatus: a.attendanceStatus,
            checkIn: a.checkIn ? a.checkIn.slice(0, 5) : '',
            checkOut: a.checkOut ? a.checkOut.slice(0, 5) : '',
            remarks: a.remarks ?? ''
          });
          this.applyStatus(a.attendanceStatus);
        },
        error: () => this.router.navigate(['/attendance'])
      });
    }
  }

  private applyStatus(status: AttendanceStatus): void {
    const noTimes = status === 'ABSENT' || status === 'ON_LEAVE';
    const { checkIn, checkOut } = this.form.controls;
    if (noTimes) {
      checkIn.setValue('', { emitEvent: false });
      checkOut.setValue('', { emitEvent: false });
      checkIn.disable({ emitEvent: false });
      checkOut.disable({ emitEvent: false });
    } else {
      checkIn.enable({ emitEvent: false });
      checkOut.enable({ emitEvent: false });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: AttendancePayload = {
      employeeId: v.employeeId as number,
      attendanceDate: v.attendanceDate,
      checkIn: v.checkIn ? v.checkIn : null,
      checkOut: v.checkOut ? v.checkOut : null,
      attendanceStatus: v.attendanceStatus,
      remarks: v.remarks ? v.remarks : null
    };
    this.saving = true;
    const call = this.id ? this.service.update(this.id, body) : this.service.create(body);
    call.subscribe({
      next: () => {
        this.notify.success(this.id ? 'Attendance corrected' : 'Attendance recorded');
        this.router.navigate(['/attendance']);
      },
      error: (err) => {
        this.saving = false;
        applyServerErrors(this.form, err);
      }
    });
  }
}
