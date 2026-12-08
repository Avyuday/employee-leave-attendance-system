import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Today as yyyy-MM-dd in the browser's local time zone. */
export function todayIso(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Date (yyyy-MM-dd) must not be after today. */
export const notFutureDate: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value as string | null;
  return value && value > todayIso() ? { futureDate: true } : null;
};

/** This control's date must be on or after the date in the sibling control `otherName`. */
export function dateOnOrAfter(otherName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const other = control.parent?.get(otherName)?.value as string | null | undefined;
    const value = control.value as string | null;
    return value && other && value < other ? { dateOrder: true } : null;
  };
}

/** This control's time must be later than the time in the sibling control `otherName`. */
export function timeAfter(otherName: string): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const other = control.parent?.get(otherName)?.value as string | null | undefined;
    const value = control.value as string | null;
    return value && other && value.slice(0, 5) <= other.slice(0, 5) ? { timeOrder: true } : null;
  };
}

/** Monday-Friday day count between two yyyy-MM-dd dates (inclusive) - mirrors the backend rule. */
export function workingDays(from: string, to: string): number {
  if (!from || !to || to < from) {
    return 0;
  }
  const cursor = new Date(from + 'T00:00:00');
  const end = new Date(to + 'T00:00:00');
  let count = 0;
  while (cursor <= end) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      count++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
}
