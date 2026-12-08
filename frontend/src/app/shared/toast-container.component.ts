import { Component, inject } from '@angular/core';
import { NotificationService } from '../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-area">
      @for (t of notify.toasts(); track t.id) {
        <div class="alert shadow-sm d-flex justify-content-between align-items-start"
             [class.alert-success]="t.type === 'success'"
             [class.alert-danger]="t.type === 'danger'"
             [class.alert-warning]="t.type === 'warning'" role="alert">
          <span>{{ t.text }}</span>
          <button type="button" class="btn-close ms-2" aria-label="Close" (click)="notify.dismiss(t.id)"></button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly notify = inject(NotificationService);
}
