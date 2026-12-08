import { Routes } from '@angular/router';

export const LEAVE_REQUEST_ROUTES: Routes = [
  {
    path: '',
    title: 'Leave requests',
    loadComponent: () => import('./leave-request-list.component').then((m) => m.LeaveRequestListComponent)
  },
  {
    path: 'new',
    title: 'New leave request',
    loadComponent: () => import('./leave-request-form.component').then((m) => m.LeaveRequestFormComponent)
  },
  {
    path: ':id/edit',
    title: 'Edit leave request',
    loadComponent: () => import('./leave-request-form.component').then((m) => m.LeaveRequestFormComponent)
  },
  {
    // route-parameter page:  /leave-requests/:id   (details + approve / reject / cancel)
    path: ':id',
    title: 'Leave request',
    loadComponent: () => import('./leave-request-detail.component').then((m) => m.LeaveRequestDetailComponent)
  }
];
