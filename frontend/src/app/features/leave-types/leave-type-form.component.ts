import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LeaveTypeRequest } from '../../core/models/models';
import { LeaveTypeService } from '../../core/services/api.services';
import { NotificationService } from '../../core/services/notification.service';
import { FormBase, applyServerErrors } from '../../core/utils/form-utils';
import { FieldErrorComponent } from '../../shared/field-error.component';

@Component({
  selector: 'app-leave-type-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, FieldErrorComponent],
  template: `
    <h2 class="h4 mb-3">{{ id ? 'Edit leave type' : 'New leave type' }}</h2>
    <div class="card"><div class="card-body">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="row g-3">
          <div class="col-md-3">
            <label class="form-label" for="leaveCode">Leave code *</label>
            <input id="leaveCode" class="form-control text-uppercase" formControlName="leaveCode"
                   [class.is-invalid]="isInvalid('leaveCode')" placeholder="e.g. AL">
            <app-field-error [control]="form.get('leaveCode')" label="Leave code"
                             patternHint="Use 2-10 letters, digits, hyphen or underscore"></app-field-error>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="leaveName">Leave name *</label>
            <input id="leaveName" class="form-control" formControlName="leaveName"
                   [class.is-invalid]="isInvalid('leaveName')" placeholder="e.g. Annual Leave">
            <app-field-error [control]="form.get('leaveName')" label="Leave name"></app-field-error>
          </div>
          <div class="col-md-3">
            <label class="form-label" for="annualQuota">Annual quota (days) *</label>
            <input id="annualQuota" type="number" step="1" class="form-control" formControlName="annualQuota"
                   [class.is-invalid]="isInvalid('annualQuota')">
            <app-field-error [control]="form.get('annualQuota')" label="Annual quota"></app-field-error>
          </div>
          <div class="col-12">
            <label class="form-label" for="description">Description</label>
            <textarea id="description" rows="2" class="form-control" formControlName="description"
                      [class.is-invalid]="isInvalid('description')"></textarea>
            <app-field-error [control]="form.get('description')" label="Description"></app-field-error>
          </div>
          <div class="col-12">
            <div class="form-check form-switch">
              <input id="active" class="form-check-input" type="checkbox" formControlName="active">
              <label class="form-check-label" for="active">Active</label>
            </div>
          </div>
        </div>
        <div class="mt-4 d-flex gap-2">
          <button class="btn btn-primary" type="submit" [disabled]="saving">
            {{ saving ? 'Saving...' : 'Save' }}
          </button>
          <a class="btn btn-outline-secondary" routerLink="/leave-types">Cancel</a>
        </div>
      </form>
    </div></div>
  `
})
export class LeaveTypeFormComponent extends FormBase implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(LeaveTypeService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);

  id: number | null = null;

  form = this.fb.nonNullable.group({
    leaveCode: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9_-]{2,10}$/)]],
    leaveName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    annualQuota: [12 as number, [Validators.required, Validators.min(1), Validators.max(365)]],
    description: ['', [Validators.maxLength(255)]],
    active: [true]
  });

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.service.get(this.id).subscribe({
        next: (t) => this.form.patchValue({
          leaveCode: t.leaveCode,
          leaveName: t.leaveName,
          annualQuota: t.annualQuota,
          description: t.description ?? '',
          active: t.active
        }),
        error: () => this.router.navigate(['/leave-types'])
      });
    }
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: LeaveTypeRequest = {
      leaveCode: v.leaveCode,
      leaveName: v.leaveName,
      annualQuota: Number(v.annualQuota),
      description: v.description ? v.description : null,
      active: v.active
    };
    this.saving = true;
    const call = this.id ? this.service.update(this.id, body) : this.service.create(body);
    call.subscribe({
      next: () => {
        this.notify.success(this.id ? 'Leave type updated' : 'Leave type created');
        this.router.navigate(['/leave-types']);
      },
      error: (err) => {
        this.saving = false;
        applyServerErrors(this.form, err);
      }
    });
  }
}
