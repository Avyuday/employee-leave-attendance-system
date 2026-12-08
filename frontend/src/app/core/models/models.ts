// Typed shapes that mirror the Spring Boot DTOs.

export type EmployeeStatus = 'ACTIVE' | 'INACTIVE';
export type LeaveStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'ON_LEAVE' | 'WORK_FROM_HOME';

export const ATTENDANCE_STATUSES: AttendanceStatus[] = ['PRESENT', 'WORK_FROM_HOME', 'HALF_DAY', 'ABSENT', 'ON_LEAVE'];
export const LEAVE_STATUSES: LeaveStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'];

export interface Department {
  id: number;
  departmentCode: string;
  departmentName: string;
  location: string;
  active: boolean;
  employeeCount: number;
}
export interface DepartmentRequest {
  departmentCode: string;
  departmentName: string;
  location: string;
  active: boolean;
}

export interface Employee {
  id: number;
  employeeCode: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string | null;
  designation: string;
  joiningDate: string;
  departmentId: number;
  departmentName: string;
  status: EmployeeStatus;
}
export interface EmployeeRequest {
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  designation: string;
  joiningDate: string;
  departmentId: number;
  status: EmployeeStatus;
}

export interface LeaveType {
  id: number;
  leaveCode: string;
  leaveName: string;
  annualQuota: number;
  description: string | null;
  active: boolean;
}
export interface LeaveTypeRequest {
  leaveCode: string;
  leaveName: string;
  annualQuota: number;
  description: string | null;
  active: boolean;
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  leaveTypeId: number;
  leaveTypeName: string;
  fromDate: string;
  toDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewedBy: string | null;
  reviewRemarks: string | null;
}
export interface LeaveRequestPayload {
  employeeId: number;
  leaveTypeId: number;
  fromDate: string;
  toDate: string;
  reason: string;
}
export interface LeaveStatusPayload {
  status: LeaveStatus;
  reviewedBy: string | null;
  reviewRemarks: string | null;
}

export interface Attendance {
  id: number;
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  attendanceDate: string;
  checkIn: string | null;
  checkOut: string | null;
  attendanceStatus: AttendanceStatus;
  remarks: string | null;
}
export interface AttendancePayload {
  employeeId: number;
  attendanceDate: string;
  checkIn: string | null;
  checkOut: string | null;
  attendanceStatus: AttendanceStatus;
  remarks: string | null;
}

export interface LeaveBalance {
  leaveTypeId: number;
  leaveCode: string;
  leaveName: string;
  annualQuota: number;
  used: number;
  pending: number;
  remaining: number;
}

export interface Dashboard {
  totalEmployees: number;
  activeEmployees: number;
  totalDepartments: number;
  pendingLeaveRequests: number;
  employeesOnLeaveToday: number;
  presentToday: number;
  attendanceThisMonth: Record<string, number>;
  leaveRequestsByStatus: Record<string, number>;
  pendingQueue: LeaveRequest[];
  upcomingLeaves: LeaveRequest[];
}

export interface MonthlySummary {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  presentDays: number;
  halfDays: number;
  absentDays: number;
  onLeaveDays: number;
  approvedLeaveDays: number;
}

/** Error body returned by the Spring Boot GlobalExceptionHandler. */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors: Record<string, string>;
}
