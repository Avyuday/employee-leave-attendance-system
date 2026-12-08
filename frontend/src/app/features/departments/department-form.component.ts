import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DepartmentRequest } from '../../core/models/models';
import { DepartmentService } from '../../core/services/api.services';
import { NotificationService } from '../../core/services/notification.service';
import { FormBase, applyServerErrors } from '../../core/utils/form-utils';
import { FieldErrorComponent } from '../../shared/field-error.component';

@Component({
  selector: 'app-department-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  template: `
    <h2 class="h4 mb-3">{{ id ? 'Edit department' : 'New department' }}</h2>
    <div class="card"><div class="card-body">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label" for="departmentCode">Department code *</label>
            <input id="departmentCode" class="form-control text-uppercase" formControlName="departmentCode"
                   [class.is-invalid]="isInvalid('departmentCode')" placeholder="e.g. ENG">
            <app-field-error [control]="form.get('departmentCode')" label="Department code"
                             patternHint="Use 2-20 letters, digits, hyphen or underscore"></app-field-error>
          </div>
          <div class="col-md-8">
            <label class="form-label" for="departmentName">Department name *</label>
            <input id="departmentName" class="form-control" formControlName="departmentName"
                   [class.is-invalid]="isInvalid('departmentName')" placeholder="e.g. Engineering">
            <app-field-error [control]="form.get('departmentName')" label="Department name"></app-field-error>
          </div>
          <div class="col-12">
            <label class="form-label" for="location">Location (used for the Google Map) *</label>
            <input id="location" class="form-control" formControlName="location"
                   [class.is-invalid]="isInvalid('location')" placeholder="e.g. Whitefield, Bengaluru, Karnataka">
            <app-field-error [control]="form.get('location')" label="Location"></app-field-error>
          </div>
          <div class="col-12">
            <div class="form-check form-switch">
              <input id="active" class="form-check-input" type="checkbox" formControlName="active">
              <label class="form-check-label" for="active">Active</label>
            </div>
            <app-field-error [control]="form.get('active')" label="Active"></app-field-error>
          </div>
        </div>
        <div class="mt-4 d-flex gap-2">
          <button class="btn btn-primary" type="submit" [disabled]="saving">
            {{ saving ? 'Saving...' : 'Save' }}
          </button>
          <a class="btn btn-outline-secondary" routerLink="/departments">Cancel</a>
        </div>
      </form>
    </div></div>
  `
})
export class DepartmentFormComponent extends FormBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(DepartmentService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  id: number | null = null;

  form = this.fb.nonNullable.group({
    departmentCode: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{2,20}$/)]],
    departmentName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    location: ['', [Validators.required, Validators.maxLength(150)]],
    active: [true]
  });

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.service.get(this.id).subscribe({
        next: (d) => this.form.patchValue({
          departmentCode: d.departmentCode,
          departmentName: d.departmentName,
          location: d.location,
          active: d.active
        }),
        error: () => this.router.navigate(['/departments'])
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const body: DepartmentRequest = this.form.getRawValue();
    this.saving = true;
    const call = this.id ? this.service.update(this.id, body) : this.service.create(body);
    call.subscribe({
      next: () => {
        this.notify.success(this.id ? 'Department updated' : 'Department created');
        this.router.navigate(['/departments']);
      },
      error: (err) => {
        this.saving = false;
        applyServerErrors(this.form, err);
      }
    });
  }
}
