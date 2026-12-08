import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Department, EmployeeRequest, EmployeeStatus } from '../../core/models/models';
import { DepartmentService, EmployeeService } from '../../core/services/api.services';
import { NotificationService } from '../../core/services/notification.service';
import { FormBase, applyServerErrors } from '../../core/utils/form-utils';
import { notFutureDate } from '../../core/utils/validators';
import { FieldErrorComponent } from '../../shared/field-error.component';

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  template: `
    <h2 class="h4 mb-3">{{ id ? 'Edit employee' : 'New employee' }}</h2>
    <div class="card"><div class="card-body">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label" for="employeeCode">Employee code *</label>
            <input id="employeeCode" class="form-control text-uppercase" formControlName="employeeCode"
                   [class.is-invalid]="isInvalid('employeeCode')" placeholder="e.g. E013">
            <app-field-error [control]="form.get('employeeCode')" label="Employee code"
                             patternHint="Use 3-20 letters, digits or hyphens"></app-field-error>
          </div>
          <div class="col-md-4">
            <label class="form-label" for="firstName">First name *</label>
            <input id="firstName" class="form-control" formControlName="firstName"
                   [class.is-invalid]="isInvalid('firstName')">
            <app-field-error [control]="form.get('firstName')" label="First name"
                             patternHint="Letters, spaces, dots, hyphens and apostrophes only"></app-field-error>
          </div>
          <div class="col-md-4">
            <label class="form-label" for="lastName">Last name *</label>
            <input id="lastName" class="form-control" formControlName="lastName"
                   [class.is-invalid]="isInvalid('lastName')">
            <app-field-error [control]="form.get('lastName')" label="Last name"
                             patternHint="Letters, spaces, dots, hyphens and apostrophes only"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="email">Email *</label>
            <input id="email" type="email" class="form-control" formControlName="email"
                   [class.is-invalid]="isInvalid('email')">
            <app-field-error [control]="form.get('email')" label="Email"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="phone">Phone</label>
            <input id="phone" class="form-control" formControlName="phone" placeholder="e.g. +919876543210"
                   [class.is-invalid]="isInvalid('phone')">
            <app-field-error [control]="form.get('phone')" label="Phone"
                             patternHint="10-15 digits, optional leading +"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="designation">Designation *</label>
            <input id="designation" class="form-control" formControlName="designation"
                   [class.is-invalid]="isInvalid('designation')">
            <app-field-error [control]="form.get('designation')" label="Designation"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="joiningDate">Joining date *</label>
            <input id="joiningDate" type="date" class="form-control" formControlName="joiningDate"
                   [class.is-invalid]="isInvalid('joiningDate')">
            <app-field-error [control]="form.get('joiningDate')" label="Joining date"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="departmentId">Department *</label>
            <select id="departmentId" class="form-select" formControlName="departmentId"
                    [class.is-invalid]="isInvalid('departmentId')">
              <option [ngValue]="null">-- select department --</option>
              @for (d of departments; track d.id) {
                <option [ngValue]="d.id" [disabled]="!d.active && d.id !== originalDepartmentId">
                  {{ d.departmentName }}{{ d.active ? '' : ' (inactive)' }}
                </option>
              }
            </select>
            <app-field-error [control]="form.get('departmentId')" label="Department"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="status">Status *</label>
            <select id="status" class="form-select" formControlName="status">
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
            <app-field-error [control]="form.get('status')" label="Status"></app-field-error>
          </div>
        </div>
        <div class="mt-4 d-flex gap-2">
          <button class="btn btn-primary" type="submit" [disabled]="saving">
            {{ saving ? 'Saving...' : 'Save' }}
          </button>
          <a class="btn btn-outline-secondary" routerLink="/employees">Cancel</a>
        </div>
      </form>
    </div></div>
  `
})
export class EmployeeFormComponent extends FormBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  id: number | null = null;
  departments: Department[] = [];
  originalDepartmentId: number | null = null;

  form = this.fb.nonNullable.group({
    employeeCode: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9-]{3,20}$/)]],
    firstName: ['', [Validators.required, Validators.pattern(/^[A-Za-z .'-]{1,50}$/)]],
    lastName: ['', [Validators.required, Validators.pattern(/^[A-Za-z .'-]{1,50}$/)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
    phone: ['', [Validators.pattern(/^$|^\+?[0-9]{10,15}$/)]],
    designation: ['', [Validators.required, Validators.maxLength(100)]],
    joiningDate: ['', [Validators.required, notFutureDate]],
    departmentId: [null as number | null, [Validators.required]],
    status: ['ACTIVE' as EmployeeStatus, [Validators.required]]
  });

  ngOnInit(): void {
    this.departmentService.list().subscribe((list) => (this.departments = list));
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.service.get(this.id).subscribe({
        next: (e) => {
          this.originalDepartmentId = e.departmentId;
          this.form.patchValue({
            employeeCode: e.employeeCode,
            firstName: e.firstName,
            lastName: e.lastName,
            email: e.email,
            phone: e.phone ?? '',
            designation: e.designation,
            joiningDate: e.joiningDate,
            departmentId: e.departmentId,
            status: e.status
          });
        },
        error: () => this.router.navigate(['/employees'])
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: EmployeeRequest = {
      employeeCode: v.employeeCode,
      firstName: v.firstName,
      lastName: v.lastName,
      email: v.email,
      phone: v.phone ? v.phone : null,
      designation: v.designation,
      joiningDate: v.joiningDate,
      departmentId: v.departmentId as number,
      status: v.status
    };
    this.saving = true;
    const call = this.id ? this.service.update(this.id, body) : this.service.create(body);
    call.subscribe({
      next: () => {
        this.notify.success(this.id ? 'Employee updated' : 'Employee created');
        this.router.navigate(['/employees']);
      },
      error: (err) => {
        this.saving = false;
        applyServerErrors(this.form, err);
      }
    });
  }
}
