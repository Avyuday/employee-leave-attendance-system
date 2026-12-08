import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Department, Employee } from '../../core/models/models';
import { DepartmentService, EmployeeService } from '../../core/services/api.services';
import { MapEmbedComponent } from '../../shared/map-embed.component';
import { StatusBadgeComponent } from '../../shared/status-badge.component';

/** Route-parameter page: /departments/:id  (also shows the Google Map for the department location). */
@Component({
  selector: 'app-department-detail',
  standalone: true,
  imports: [RouterLink, StatusBadgeComponent, MapEmbedComponent],
  template: `
    @if (department; as d) {
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h2 class="h4 mb-0">{{ d.departmentName }} <small class="text-muted">({{ d.departmentCode }})</small></h2>
        <div>
          <a class="btn btn-outline-primary me-2" [routerLink]="['/departments', d.id, 'edit']">Edit</a>
          <a class="btn btn-outline-secondary" routerLink="/departments">Back</a>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-5">
          <div class="card mb-3"><div class="card-body">
            <dl class="row mb-0">
              <dt class="col-sm-4">Status</dt>
              <dd class="col-sm-8"><app-status-badge [value]="d.active ? 'ACTIVE' : 'INACTIVE'"></app-status-badge></dd>
              <dt class="col-sm-4">Location</dt><dd class="col-sm-8">{{ d.location }}</dd>
              <dt class="col-sm-4">Employees</dt><dd class="col-sm-8">{{ d.employeeCount }}</dd>
            </dl>
          </div></div>
          <div class="card"><div class="card-body">
            <h3 class="h6">Office location (Google Maps)</h3>
            <app-map-embed [query]="d.location"></app-map-embed>
          </div></div>
        </div>

        <div class="col-lg-7">
          <div class="card"><div class="card-body">
            <h3 class="h6">Employees in this department</h3>
            @if (employees.length === 0) {
              <p class="text-muted mb-0">No employees yet.</p>
            } @else {
              <table class="table table-sm align-middle mb-0">
                <thead><tr><th>Code</th><th>Name</th><th>Designation</th><th>Status</th></tr></thead>
                <tbody>
                  @for (e of employees; track e.id) {
                    <tr>
                      <td>{{ e.employeeCode }}</td>
                      <td><a [routerLink]="['/employees', e.id]">{{ e.fullName }}</a></td>
                      <td>{{ e.designation }}</td>
                      <td><app-status-badge [value]="e.status"></app-status-badge></td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </div></div>
        </div>
      </div>
    } @else {
      <div class="text-center p-5"><div class="spinner-border text-primary"></div></div>
    }
  `
})
export class DepartmentDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly departments = inject(DepartmentService);
  private readonly employeeService = inject(EmployeeService);

  department: Department | null = null;
  employees: Employee[] = [];

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.departments.get(id).subscribe({
      next: (d) => {
        this.department = d;
        this.employeeService.list({ departmentId: id }).subscribe((list) => (this.employees = list));
      },
      error: () => this.router.navigate(['/departments'])
    });
  }
}
