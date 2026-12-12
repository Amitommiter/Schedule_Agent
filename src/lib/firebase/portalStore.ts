import { Timestamp, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import type {
  AttendanceRecord,
  SyncedPortalSnapshot,
  TimetableEntry,
} from "@/lib/portal/types";
import { getFirebaseDb } from "./client";

const PORTAL_DOC_ID = "current";

export function subscribeToSavedPortalSnapshot(
  uid: string,
  onData: (snapshot: SyncedPortalSnapshot | null) => void,
  onError: (err: Error) => void
): () => void {
  const db = getFirebaseDb();
  const ref = doc(db, "users", uid, "portals", PORTAL_DOC_ID);

  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }

      const data = snap.data();
      let timetable: TimetableEntry[] = [];
      let attendance: AttendanceRecord[] = [];

      try {
        timetable = JSON.parse(String(data.timetableJson ?? "[]")) as TimetableEntry[];
      } catch {
        timetable = [];
      }

      try {
        attendance = JSON.parse(String(data.attendanceJson ?? "[]")) as AttendanceRecord[];
      } catch {
        attendance = [];
      }

      const syncedTs = data.syncedAt as Timestamp | undefined;
      onData({
        profile: {
          college: String(data.collegeName ?? data.collegeHost ?? ""),
          collegeHost: String(data.collegeHost ?? ""),
          collegeRollNo: String(data.collegeRollNo ?? ""),
          examRollNo: String(data.examRollNo ?? ""),
          name: String(data.studentName ?? ""),
          course: String(data.course ?? ""),
          part: String(data.part ?? ""),
          semester: String(data.semester ?? ""),
        },
        timetable,
        attendance,
        attendanceSummary: {
          totalDelivered: Number(data.totalDelivered ?? 0),
          totalAttended: Number(data.totalAttended ?? 0),
          percentIncludingMedical: Number(data.percentIncludingMedical ?? 0),
        },
        syncedAt: syncedTs ? syncedTs.toDate().toISOString() : new Date().toISOString(),
      });
    },
    (err) => onError(err)
  );
}

export async function savePortalSnapshot(
  uid: string,
  snapshot: SyncedPortalSnapshot
): Promise<void> {
  const db = getFirebaseDb();
  const ref = doc(db, "users", uid, "portals", PORTAL_DOC_ID);

  await setDoc(ref, {
    ownerUid: uid,
    collegeHost: snapshot.profile.collegeHost.slice(0, 120),
    collegeName: snapshot.profile.college.slice(0, 160),
    collegeRollNo: snapshot.profile.collegeRollNo.slice(0, 40),
    examRollNo: snapshot.profile.examRollNo.slice(0, 40),
    studentName: snapshot.profile.name.slice(0, 120),
    course: snapshot.profile.course.slice(0, 160),
    part: snapshot.profile.part.slice(0, 20),
    semester: snapshot.profile.semester.slice(0, 20),
    timetableJson: JSON.stringify(snapshot.timetable).slice(0, 100000),
    attendanceJson: JSON.stringify(snapshot.attendance).slice(0, 200000),
    totalDelivered: Math.max(0, Math.trunc(snapshot.attendanceSummary.totalDelivered)),
    totalAttended: Math.max(0, Math.trunc(snapshot.attendanceSummary.totalAttended)),
    percentIncludingMedical: Number(
      Math.min(100, Math.max(0, snapshot.attendanceSummary.percentIncludingMedical)).toFixed(2)
    ),
    syncedAt: Timestamp.fromDate(new Date(snapshot.syncedAt)),
    updatedAt: serverTimestamp(),
  });
}

export async function clearSavedPortalSnapshot(uid: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "users", uid, "portals", PORTAL_DOC_ID));
}
