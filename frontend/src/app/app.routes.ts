import { Routes } from '@angular/router';

/**
 * Every feature is LAZY LOADED:
 *  - loadComponent  -> one standalone component (dashboard, 404)
 *  - loadChildren   -> a feature route file (list / new / :id / :id/edit)
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent)
  },
  {
    path: 'departments',
    loadChildren: () => import('./features/departments/departments.routes').then((m) => m.DEPARTMENT_ROUTES)
  },
  {
    path: 'employees',
    loadChildren: () => import('./features/employees/employees.routes').then((m) => m.EMPLOYEE_ROUTES)
  },
  {
    path: 'leave-types',
    loadChildren: () => import('./features/leave-types/leave-types.routes').then((m) => m.LEAVE_TYPE_ROUTES)
  },
  {
    path: 'leave-requests',
    loadChildren: () => import('./features/leave-requests/leave-requests.routes').then((m) => m.LEAVE_REQUEST_ROUTES)
  },
  {
    path: 'attendance',
    loadChildren: () => import('./features/attendance/attendance.routes').then((m) => m.ATTENDANCE_ROUTES)
  },
  {
    path: '**',
    title: 'Not found',
    loadComponent: () => import('./shared/not-found.component').then((m) => m.NotFoundComponent)
  }
];
