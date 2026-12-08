import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Shows the field-level validation message for one form control (client-side and server-side). */
@Component({
  selector: 'app-field-error',
  standalone: true,
  template: `
    @if (control && control.invalid && (control.touched || control.dirty)) {
      <div class="invalid-feedback">{{ message() }}</div>
    }
  `
})
export class FieldErrorComponent {
  @Input() control: AbstractControl | null = null;
  @Input() label = 'This field';
  /** Text shown when a pattern validator fails. */
  @Input() patternHint = '';

  message(): string {
    const e = this.control?.errors;
    if (!e) {
      return '';
    }
    if (e['server']) { return String(e['server']); }
    if (e['required']) { return `${this.label} is required`; }
    if (e['minlength']) { return `${this.label} must be at least ${e['minlength'].requiredLength} characters`; }
    if (e['maxlength']) { return `${this.label} must be at most ${e['maxlength'].requiredLength} characters`; }
    if (e['email']) { return 'Enter a valid email address'; }
    if (e['pattern']) { return this.patternHint || `${this.label} has an invalid format`; }
    if (e['min']) { return `${this.label} must be at least ${e['min'].min}`; }
    if (e['max']) { return `${this.label} must be at most ${e['max'].max}`; }
    if (e['futureDate']) { return `${this.label} cannot be in the future`; }
    if (e['dateOrder']) { return 'To date cannot be before from date'; }
    if (e['timeOrder']) { return 'Check-out must be later than check-in'; }
    return `${this.label} is invalid`;
  }
}
