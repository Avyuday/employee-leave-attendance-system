import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Attendance, AttendancePayload, Dashboard, Department, DepartmentRequest, Employee, EmployeeRequest,
  LeaveBalance, LeaveRequest, LeaveRequestPayload, LeaveStatusPayload, LeaveType, LeaveTypeRequest, MonthlySummary
} from '../models/models';
import { CrudService, QueryParams, toHttpParams } from './crud.service';

@Injectable({ providedIn: 'root' })
export class DepartmentService extends CrudService<Department, DepartmentRequest> {
  protected readonly resource = 'departments';
}

@Injectable({ providedIn: 'root' })
export class EmployeeService extends CrudService<Employee, EmployeeRequest> {
  protected readonly resource = 'employees';

  leaveBalance(id: number, year: number): Observable<LeaveBalance[]> {
    return this.http.get<LeaveBalance[]>(`${this.url}/${id}/leave-balance`, { params: toHttpParams({ year }) });
  }
}

@Injectable({ providedIn: 'root' })
export class LeaveTypeService extends CrudService<LeaveType, LeaveTypeRequest> {
  protected readonly resource = 'leave-types';
}

@Injectable({ providedIn: 'root' })
export class LeaveRequestService extends CrudService<LeaveRequest, LeaveRequestPayload> {
  protected readonly resource = 'leave-requests';

  /** Approve / reject / cancel. */
  updateStatus(id: number, body: LeaveStatusPayload): Observable<LeaveRequest> {
    return this.http.put<LeaveRequest>(`${this.url}/${id}/status`, body);
  }
}

@Injectable({ providedIn: 'root' })
export class AttendanceService extends CrudService<Attendance, AttendancePayload> {
  protected readonly resource = 'attendance';
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly http = inject(HttpClient);

  dashboard(): Observable<Dashboard> {
    return this.http.get<Dashboard>(`${environment.apiUrl}/reports/dashboard`);
  }

  monthly(params: QueryParams): Observable<MonthlySummary[]> {
    return this.http.get<MonthlySummary[]>(`${environment.apiUrl}/reports/monthly`, { params: toHttpParams(params) });
  }
}
