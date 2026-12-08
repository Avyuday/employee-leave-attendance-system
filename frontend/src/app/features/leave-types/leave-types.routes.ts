import { Routes } from '@angular/router';

export const LEAVE_TYPE_ROUTES: Routes = [
  {
    path: '',
    title: 'Leave types',
    loadComponent: () => import('./leave-type-list.component').then((m) => m.LeaveTypeListComponent)
  },
  {
    path: 'new',
    title: 'New leave type',
    loadComponent: () => import('./leave-type-form.component').then((m) => m.LeaveTypeFormComponent)
  },
  {
    path: ':id/edit',
    title: 'Edit leave type',
    loadComponent: () => import('./leave-type-form.component').then((m) => m.LeaveTypeFormComponent)
  },
  {
    // route-parameter page:  /leave-types/:id
    path: ':id',
    title: 'Leave type details',
    loadComponent: () => import('./leave-type-detail.component').then((m) => m.LeaveTypeDetailComponent)
  }
];
