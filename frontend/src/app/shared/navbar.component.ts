import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-lg navbar-dark bg-dark sticky-top">
      <div class="container">
        <a class="navbar-brand" routerLink="/dashboard">HR Leave &amp; Attendance</a>
        <button class="navbar-toggler" type="button" (click)="open = !open" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" [class.show]="open">
          <ul class="navbar-nav ms-auto">
            @for (link of links; track link.path) {
              <li class="nav-item">
                <a class="nav-link" [routerLink]="link.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: link.exact }" (click)="open = false">
                  {{ link.label }}
                </a>
              </li>
            }
          </ul>
        </div>
      </div>
    </nav>
  `
})
export class NavbarComponent {
  open = false;

  readonly links = [
    { path: '/dashboard', label: 'Dashboard', exact: false },
    { path: '/departments', label: 'Departments', exact: false },
    { path: '/employees', label: 'Employees', exact: false },
    { path: '/leave-types', label: 'Leave Types', exact: false },
    { path: '/leave-requests', label: 'Leave Requests', exact: false },
    { path: '/attendance', label: 'Attendance', exact: true },
    { path: '/attendance/monthly', label: 'Monthly View', exact: false }
  ];
}
