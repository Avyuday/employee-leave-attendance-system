import { Routes } from '@angular/router';

export const ATTENDANCE_ROUTES: Routes = [
  {
    path: '',
    title: 'Attendance',
    loadComponent: () => import('./attendance-list.component').then((m) => m.AttendanceListComponent)
  },
  {
    path: 'new',
    title: 'Mark attendance',
    loadComponent: () => import('./attendance-form.component').then((m) => m.AttendanceFormComponent)
  },
  {
    // must come before ':id/edit' so "monthly" is not treated as an id
    path: 'monthly',
    title: 'Monthly attendance and leave',
    loadComponent: () => import('./monthly-view.component').then((m) => m.MonthlyViewComponent)
  },
  {
    // route-parameter page:  /attendance/:id/edit
    path: ':id/edit',
    title: 'Correct attendance',
    loadComponent: () => import('./attendance-form.component').then((m) => m.AttendanceFormComponent)
  }
];
