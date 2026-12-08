import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';
import { ApiError } from '../models/models';

/** Copies backend field-level errors (400 / 409 / 422) onto the matching form controls. */
export function applyServerErrors(form: FormGroup, err: unknown): void {
  const body = (err as HttpErrorResponse | undefined)?.error as Partial<ApiError> | undefined;
  const fieldErrors = body?.fieldErrors;
  if (!fieldErrors) {
    return;
  }
  Object.keys(fieldErrors).forEach((field) => {
    const control = form.get(field);
    if (control) {
      control.setErrors({ server: fieldErrors[field] });
      control.markAsTouched();
    }
  });
}

/** Small base class that gives every form component the same `isInvalid` helper. */
export abstract class FormBase {
  abstract form: FormGroup;
  saving = false;

  isInvalid(name: string): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }
}
