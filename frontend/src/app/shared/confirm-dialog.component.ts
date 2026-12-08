import { Component, inject } from '@angular/core';
import { ConfirmService } from '../core/services/confirm.service';

/** Reusable confirmation dialog, driven by ConfirmService. Mounted once in AppComponent. */
@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (confirm.state(); as s) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">{{ s.title }}</h5>
            </div>
            <div class="modal-body">{{ s.message }}</div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline-secondary" (click)="confirm.answer(false)">Cancel</button>
              <button type="button" class="btn" [class.btn-danger]="s.danger" [class.btn-primary]="!s.danger"
                      (click)="confirm.answer(true)">{{ s.confirmText || 'Confirm' }}</button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class ConfirmDialogComponent {
  readonly confirm = inject(ConfirmService);
}
