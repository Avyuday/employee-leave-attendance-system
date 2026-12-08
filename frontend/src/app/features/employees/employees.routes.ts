import { Routes } from '@angular/router';

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    title: 'Employees',
    loadComponent: () => import('./employee-list.component').then((m) => m.EmployeeListComponent)
  },
  {
    path: 'new',
    title: 'New employee',
    loadComponent: () => import('./employee-form.component').then((m) => m.EmployeeFormComponent)
  },
  {
    path: ':id/edit',
    title: 'Edit employee',
    loadComponent: () => import('./employee-form.component').then((m) => m.EmployeeFormComponent)
  },
  {
    // route-parameter page:  /employees/:id
    path: ':id',
    title: 'Employee details',
    loadComponent: () => import('./employee-detail.component').then((m) => m.EmployeeDetailComponent)
  }
];
