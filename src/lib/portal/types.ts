export type PortalAuthMode = "password" | "dob";

export interface CollegePortalOption {
  id: string;
  name: string;
  shortName: string;
  host: string;
  authMode: PortalAuthMode;
}

export interface StudentProfile {
  college: string;
  collegeHost: string;
  collegeRollNo: string;
  examRollNo: string;
  name: string;
  course: string;
  part: string;
  semester: string;
}

export interface TimetableEntry {
  srNo: string;
  paperId: string;
  paperName: string;
  facultyName: string;
  section: string;
  day: string;
  period: string;
  roomName: string;
}

export interface AttendanceRecord {
  srNo: string;
  paperCode: string;
  paperName: string;
  paperType: string;
  month: string;
  lecturesHeld: number;
  lecturesAttended: number;
  benefitMedical: number;
  benefitOther: number;
  totalBenefit: number;
  finalHeld: number;
  finalAttended: number;
  facultyCode: string;
  facultyName: string;
}

export interface AttendanceSummary {
  totalDelivered: number;
  totalAttended: number;
  percentIncludingMedical: number;
}

export interface SyncedPortalSnapshot {
  profile: StudentProfile;
  timetable: TimetableEntry[];
  attendance: AttendanceRecord[];
  attendanceSummary: AttendanceSummary;
  syncedAt: string;
}

export interface PortalSyncRequestPayload {
  collegeHost: string;
  rollNo: string;
  studentName: string;
  password?: string;
  dobDay?: string;
  dobMonth?: string;
  dobYear?: string;
  timetablePath?: string;
  attendancePath?: string;
}
