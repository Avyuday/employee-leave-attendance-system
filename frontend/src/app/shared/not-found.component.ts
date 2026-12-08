import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="text-center py-5">
      <h1 class="display-4">404</h1>
      <p class="lead">That page does not exist.</p>
      <a class="btn btn-primary" routerLink="/dashboard">Back to dashboard</a>
    </div>
  `
})
export class NotFoundComponent {}
