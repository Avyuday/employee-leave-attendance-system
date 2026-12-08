import { Component, Input } from '@angular/core';

/** Reusable coloured status indicator (ACTIVE, PENDING, APPROVED, PRESENT, ...). */
@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `<span [class]="'badge ' + cssClass()">{{ label() }}</span>`
})
export class StatusBadgeComponent {
  @Input() value = '';

  label(): string {
    return (this.value || '').replace(/_/g, ' ');
  }

  cssClass(): string {
    switch (this.value) {
      case 'ACTIVE':
      case 'APPROVED':
      case 'PRESENT':
        return 'text-bg-success';
      case 'PENDING':
      case 'HALF_DAY':
        return 'text-bg-warning';
      case 'REJECTED':
      case 'ABSENT':
      case 'INACTIVE':
        return 'text-bg-danger';
      case 'WORK_FROM_HOME':
        return 'text-bg-info';
      default:
        return 'text-bg-secondary';
    }
  }
}
