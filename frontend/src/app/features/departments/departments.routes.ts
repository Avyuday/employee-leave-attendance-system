import { Routes } from '@angular/router';

export const DEPARTMENT_ROUTES: Routes = [
  {
    path: '',
    title: 'Departments',
    loadComponent: () => import('./department-list.component').then((m) => m.DepartmentListComponent)
  },
  {
    path: 'new',
    title: 'New department',
    loadComponent: () => import('./department-form.component').then((m) => m.DepartmentFormComponent)
  },
  {
    path: ':id/edit',
    title: 'Edit department',
    loadComponent: () => import('./department-form.component').then((m) => m.DepartmentFormComponent)
  },
  {
    // route-parameter page:  /departments/:id
    path: ':id',
    title: 'Department details',
    loadComponent: () => import('./department-detail.component').then((m) => m.DepartmentDetailComponent)
  }
];
