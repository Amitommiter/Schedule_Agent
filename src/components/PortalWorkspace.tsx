"use client";

import { User } from "firebase/auth";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { runReducedSafeMotion } from "@/lib/motion/gsap";
import { signOutUser } from "@/lib/firebase/auth";
import {
  clearSavedPortalSnapshot,
  savePortalSnapshot,
  subscribeToSavedPortalSnapshot,
} from "@/lib/firebase/portalStore";
import {
  DEFAULT_ATTENDANCE_PATH,
  DEFAULT_TIMETABLE_PATH,
  VERIFIED_DU_PORTALS,
} from "@/lib/portal/colleges";
import type {
  AttendanceRecord,
  PortalAuthMode,
  SyncedPortalSnapshot,
  TimetableEntry,
} from "@/lib/portal/types";

type ActiveTab = "daily" | "weekly" | "attendance";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const DAY_ORDER: Record<string, number> = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};

function getInitialWeekday(): string {
  const idx = new Date().getDay(); // 0=Sun..6=Sat
  if (idx >= 1 && idx <= 6) {
    return WEEKDAYS[idx - 1];
  }
  return "Monday";
}

function getPeriodRank(period: string): number {
  const m = period.match(/P\s*(\d+)/i);
  if (m) return Number(m[1]);
  return 999;
}

function sortTimetableRows(rows: TimetableEntry[]): TimetableEntry[] {
  return [...rows].sort((a, b) => {
    const da = DAY_ORDER[a.day.trim().toLowerCase()] ?? 99;
    const db = DAY_ORDER[b.day.trim().toLowerCase()] ?? 99;
    if (da !== db) return da - db;
    const pa = getPeriodRank(a.period);
    const pb = getPeriodRank(b.period);
    if (pa !== pb) return pa - pb;
    return Number(a.srNo) - Number(b.srNo);
  });
}

function attendanceTone(pct: number): "good" | "warn" | "low" {
  if (pct >= 75) return "good";
  if (pct >= 67) return "warn";
  return "low";
}

function formatSyncTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "Recently";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(dt);
}

export function PortalWorkspace({ user }: { user: User }) {
  const [savedState, setSavedState] = useState<{
    uid: string | null;
    snapshot: SyncedPortalSnapshot | null;
    error: string | null;
  }>({ uid: null, snapshot: null, error: null });

  const [selectedCollegeId, setSelectedCollegeId] = useState<string>(
    VERIFIED_DU_PORTALS[0].id
  );
  const [customHost, setCustomHost] = useState("");
  const [customAuthMode, setCustomAuthMode] = useState<PortalAuthMode>("password");
  const [showPaths, setShowPaths] = useState(false);
  const [timetablePath, setTimetablePath] = useState(DEFAULT_TIMETABLE_PATH);
  const [attendancePath, setAttendancePath] = useState(DEFAULT_ATTENDANCE_PATH);

  const [rollNo, setRollNo] = useState("");
  const [studentName, setStudentName] = useState("");
  const [portalPassword, setPortalPassword] = useState("");
  const [showPortalPassword, setShowPortalPassword] = useState(false);
  const [dobDay, setDobDay] = useState("1");
  const [dobMonth, setDobMonth] = useState("1");
  const [dobYear, setDobYear] = useState("2006");

  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>("daily");
  const [selectedDay, setSelectedDay] = useState<string>(() => getInitialWeekday());
  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [paperTypeFilter, setPaperTypeFilter] = useState<string>("all");

  useEffect(() => {
    const unsubscribe = subscribeToSavedPortalSnapshot(
      user.uid,
      (snapshot) => {
        setSavedState({ uid: user.uid, snapshot, error: null });
        if (snapshot) {
          setRollNo((prev) => prev || snapshot.profile.collegeRollNo);
          setStudentName((prev) => prev || snapshot.profile.name);
          const preset = VERIFIED_DU_PORTALS.find(
            (c) => c.host === snapshot.profile.collegeHost
          );
          if (preset) {
            setSelectedCollegeId(preset.id);
          } else if (snapshot.profile.collegeHost) {
            setSelectedCollegeId("custom");
            setCustomHost(snapshot.profile.collegeHost);
          }
        }
      },
      () => {
        setSavedState({
          uid: user.uid,
          snapshot: null,
          error: "Could not load saved portal schedule.",
        });
      }
    );

    return unsubscribe;
  }, [user.uid]);

  const loadingSaved = savedState.uid !== user.uid;
  const snapshot = savedState.uid === user.uid ? savedState.snapshot : null;
  const storageError = savedState.uid === user.uid ? savedState.error : null;

  const selectedPreset = VERIFIED_DU_PORTALS.find(
    (c) => c.id === selectedCollegeId
  );
  const isCustomCollege = selectedCollegeId === "custom";
  const resolvedHost = isCustomCollege
    ? customHost.trim()
    : (selectedPreset?.host ?? VERIFIED_DU_PORTALS[0].host);
  const effectiveAuthMode: PortalAuthMode = isCustomCollege
    ? customAuthMode
    : (selectedPreset?.authMode ?? "password");

  const sortedTimetable = useMemo(
    () => sortTimetableRows(snapshot?.timetable ?? []),
    [snapshot]
  );

  const availableDays = useMemo(() => {
    const set = new Set<string>(WEEKDAYS);
    for (const row of sortedTimetable) {
      if (row.day) set.add(row.day);
    }
    return [...set];
  }, [sortedTimetable]);

  const filteredDailyRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedTimetable.filter((row) => {
      if (
        selectedDay !== "all" &&
        row.day.trim().toLowerCase() !== selectedDay.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return `${row.paperName} ${row.paperId} ${row.facultyName} ${row.roomName} ${row.section}`
        .toLowerCase()
        .includes(q);
    });
  }, [searchQuery, selectedDay, sortedTimetable]);

  const filteredWeeklyRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedTimetable;
    return sortedTimetable.filter((row) =>
      `${row.day} ${row.paperName} ${row.paperId} ${row.facultyName} ${row.roomName} ${row.section}`
        .toLowerCase()
        .includes(q)
    );
  }, [searchQuery, sortedTimetable]);

  const workspaceBoardRef = useRef<HTMLDivElement | null>(null);
  const syncIconRef = useRef<SVGSVGElement | null>(null);
  const summaryCardRef = useRef<HTMLDivElement | null>(null);
  const tabPanelRef = useRef<HTMLDivElement | null>(null);
  const practicalTotals = useMemo(() => {
    const rows = (snapshot?.attendance ?? []).filter(
      (r) => r.paperType.toUpperCase() === "PE"
    );
    const held = rows.reduce((sum, r) => sum + r.finalHeld, 0);
    const attended = rows.reduce((sum, r) => sum + r.finalAttended, 0);
    const pct = held > 0 ? Number(((attended / held) * 100).toFixed(2)) : 0;
    return { count: rows.length, held, attended, pct };
  }, [snapshot]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    for (const row of snapshot?.attendance ?? []) {
      if (row.month) months.add(row.month);
    }
    return [...months];
  }, [snapshot]);

  const subjectSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        paperCode: string;
        paperName: string;
        paperType: string;
        facultyName: string;
        held: number;
        attended: number;
        benefits: number;
      }
    >();

    for (const row of snapshot?.attendance ?? []) {
      const key = `${row.paperCode}__${row.paperType}`;
      const existing = map.get(key);
      if (existing) {
        existing.held += row.finalHeld;
        existing.attended += row.finalAttended;
        existing.benefits += row.totalBenefit;
      } else {
        map.set(key, {
          key,
          paperCode: row.paperCode,
          paperName: row.paperName,
          paperType: row.paperType,
          facultyName: row.facultyName,
          held: row.finalHeld,
          attended: row.finalAttended,
          benefits: row.totalBenefit,
        });
      }
    }

    return [...map.values()].map((item) => ({
      ...item,
      percent:
        item.held > 0
          ? Number(((item.attended / item.held) * 100).toFixed(1))
          : 0,
    }));
  }, [snapshot]);

  const filteredAttendanceRows = useMemo<AttendanceRecord[]>(() => {
    return (snapshot?.attendance ?? []).filter((row) => {
      if (
        monthFilter !== "all" &&
        row.month.toLowerCase() !== monthFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        paperTypeFilter !== "all" &&
        row.paperType.toUpperCase() !== paperTypeFilter.toUpperCase()
      ) {
        return false;
      }
      return true;
    });
  }, [monthFilter, paperTypeFilter, snapshot]);

  const syncedAt = snapshot?.syncedAt;

  useEffect(() => {
    if (!workspaceBoardRef.current) return;
    const board = workspaceBoardRef.current;

    return runReducedSafeMotion(board, (g) => {
      const cols = board.querySelectorAll(":scope > .workspace-composer, :scope > .workspace-list-col");
      if (cols.length > 0) {
        g.fromTo(
          cols,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.1,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      }
    });
  }, []);

  useEffect(() => {
    if (!syncing || !syncIconRef.current) return;
    const icon = syncIconRef.current;

    return runReducedSafeMotion(icon, (g) => {
      g.to(icon, {
        rotation: 360,
        duration: 0.9,
        repeat: -1,
        ease: "none",
      });
    });
  }, [syncing]);

  useEffect(() => {
    if (!syncedAt || !summaryCardRef.current) return;
    const card = summaryCardRef.current;

    return runReducedSafeMotion(card, (g) => {
      g.fromTo(
        card,
        { opacity: 0.5, y: 16, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.48,
          ease: "expo.out",
          clearProps: "transform,opacity",
        }
      );

      const kpis = card.querySelectorAll(".portal-kpi");
      if (kpis.length > 0) {
        g.fromTo(
          kpis,
          { y: 14, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.08,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      }

      card.querySelectorAll<HTMLElement>("[data-gsap-count]").forEach((el) => {
        const target = Number(el.dataset.gsapTarget ?? "0");
        const decimals = Number(el.dataset.gsapDecimals ?? "0");
        const suffix = el.dataset.gsapSuffix ?? "";
        if (!Number.isFinite(target)) return;

        const state = { value: 0 };
        g.to(state, {
          value: target,
          duration: 0.85,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = `${
              decimals > 0 ? state.value.toFixed(decimals) : Math.round(state.value)
            }${suffix}`;
          },
          onComplete: () => {
            el.textContent = `${
              decimals > 0 ? Number(target.toFixed(decimals)) : target
            }${suffix}`;
          },
        });
      });
    });
  }, [syncedAt]);

  useEffect(() => {
    if (!syncedAt || !tabPanelRef.current) return;
    const panel = tabPanelRef.current;

    return runReducedSafeMotion(panel, (g) => {
      g.fromTo(
        panel,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.35,
          ease: "power3.out",
          clearProps: "transform,opacity",
        }
      );

      const rows = panel.querySelectorAll(".portal-class-row, .portal-table tbody tr");
      if (rows.length > 0) {
        g.fromTo(
          rows,
          { opacity: 0, x: -12 },
          {
            opacity: 1,
            x: 0,
            duration: 0.34,
            stagger: { each: 0.025, from: "start" },
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      }
    });
  }, [activeTab, selectedDay, syncedAt]);

  async function handleSync(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSyncError(null);
    setSyncNotice(null);

    if (!resolvedHost) {
      setSyncError("Select a college or enter a valid college portal hostname.");
      return;
    }
    if (!rollNo.trim() || !studentName.trim()) {
      setSyncError("Enter both College Roll No. and Student Name.");
      return;
    }
    if (effectiveAuthMode === "password" && !portalPassword) {
      setSyncError("Enter your college portal password to sync.");
      return;
    }

    setSyncing(true);
    try {
      const idToken = await user.getIdToken();
      const apiBase = (
        process.env.NEXT_PUBLIC_PORTAL_API_URL ?? ""
      ).replace(/\/$/, "");
      const response = await fetch(`${apiBase}/api/portal/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          collegeHost: resolvedHost,
          rollNo: rollNo.trim(),
          studentName: studentName.trim(),
          password:
            effectiveAuthMode === "password" ? portalPassword : undefined,
          dobDay: effectiveAuthMode === "dob" ? dobDay : undefined,
          dobMonth: effectiveAuthMode === "dob" ? dobMonth : undefined,
          dobYear: effectiveAuthMode === "dob" ? dobYear : undefined,
          timetablePath: showPaths ? timetablePath.trim() : undefined,
          attendancePath: showPaths ? attendancePath.trim() : undefined,
        }),
      });

      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          response.status === 404 || response.status === 405
            ? "Live portal sync requires the server runtime (use http://localhost:3000 or connect a Node sync backend). Static Firebase Hosting shows your saved schedule."
            : `Unexpected server response (${response.status}).`
        );
      }

      const body = (await response.json()) as
        | SyncedPortalSnapshot
        | { error?: string };

      if (!response.ok || !("profile" in body)) {
        throw new Error(
          "error" in body && body.error
            ? body.error
            : "Could not sync data from the college portal."
        );
      }

      await savePortalSnapshot(user.uid, body);
      setPortalPassword("");
      setSyncNotice(
        `Synced ${body.timetable.length} class slots and ${body.attendance.length} attendance rows from ${body.profile.college}.`
      );
    } catch (err) {
      setSyncError(
        err instanceof TypeError && /fetch/i.test(err.message)
          ? "Could not reach the sync server on localhost:3000. Wait a second and try again."
          : err instanceof Error
            ? err.message
            : "Portal sync failed. Check your details and try again."
      );
    } finally {
      setSyncing(false);
    }
  }

  async function handleClearSaved() {
    setSyncError(null);
    setSyncNotice(null);
    try {
      await clearSavedPortalSnapshot(user.uid);
      setSyncNotice("Saved timetable and attendance cleared.");
    } catch {
      setSyncError("Unable to clear saved schedule data.");
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutUser();
    } finally {
      setSigningOut(false);
    }
  }

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 28 }, (_, i) => String(currentYear - 16 - i));
  }, []);

  return (
    <div className="wrap workspace-shell">
      <div className="workspace-head-row">
        <div>
          <p className="t-label muted">Student Portal Workspace</p>
          <h1>
            {snapshot
              ? `${snapshot.profile.name} — ${snapshot.profile.college}`
              : "Connect your college portal"}
          </h1>
          <p className="muted t-small">
            Signed in as {user.displayName || user.email}
            {snapshot
              ? ` · ${snapshot.profile.collegeRollNo} · ${snapshot.profile.course}`
              : ""}
          </p>
        </div>

        <div className="schedule-row__actions">
          {snapshot && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={handleClearSaved}
            >
              Clear data
            </button>
          )}
          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>

      <div ref={workspaceBoardRef} className="workspace-board">
        <div className="card workspace-composer">
          <div className="stack-4">
            <div>
              <h2>College Portal Credentials</h2>
              <p className="muted t-small">
                Passwords are used only during sync and never saved.
              </p>
            </div>

            <form onSubmit={handleSync} className="sa-form" noValidate>
              <div className="field field--full">
                <label htmlFor="college-select">College portal</label>
                <select
                  id="college-select"
                  value={selectedCollegeId}
                  onChange={(e) => {
                    setSelectedCollegeId(e.target.value);
                    setSyncError(null);
                  }}
                >
                  <optgroup label="Password-login portals">
                    {VERIFIED_DU_PORTALS.filter(
                      (c) => c.authMode === "password"
                    ).map((college) => (
                      <option key={college.id} value={college.id}>
                        {college.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Date-of-birth portals">
                    {VERIFIED_DU_PORTALS.filter(
                      (c) => c.authMode === "dob"
                    ).map((college) => (
                      <option key={college.id} value={college.id}>
                        {college.name}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Custom">
                    <option value="custom">
                      Other compatible DU college (Custom URL)
                    </option>
                  </optgroup>
                </select>
              </div>

              {isCustomCollege && (
                <>
                  <div className="field field--full">
                    <label htmlFor="custom-host">College portal domain</label>
                    <input
                      id="custom-host"
                      type="text"
                      placeholder="e.g., aryabhattacollege.in"
                      value={customHost}
                      onChange={(e) => setCustomHost(e.target.value)}
                    />
                  </div>
                  <div className="field field--full">
                    <label htmlFor="custom-auth-mode">Portal login mode</label>
                    <select
                      id="custom-auth-mode"
                      value={customAuthMode}
                      onChange={(e) =>
                        setCustomAuthMode(e.target.value as PortalAuthMode)
                      }
                    >
                      <option value="password">Password</option>
                      <option value="dob">Date of birth</option>
                    </select>
                  </div>
                </>
              )}

              <div className="field field--full">
                <label htmlFor="roll-no">College Roll No.</label>
                <input
                  id="roll-no"
                  type="text"
                  required
                  maxLength={40}
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                />
              </div>

              <div className="field field--full">
                <label htmlFor="student-name">Student Name (on portal)</label>
                <input
                  id="student-name"
                  type="text"
                  required
                  placeholder="Exact name as printed on college ID"
                  maxLength={120}
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                />
              </div>

              {effectiveAuthMode === "password" ? (
                <div className="field field--full">
                  <label htmlFor="portal-password">College Portal Password</label>
                  <div className="password-row">
                    <input
                      id="portal-password"
                      type={showPortalPassword ? "text" : "password"}
                      required
                      autoComplete="off"
                      value={portalPassword}
                      onChange={(e) => setPortalPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      aria-label={
                        showPortalPassword ? "Hide password" : "Show password"
                      }
                      onClick={() => setShowPortalPassword((prev) => !prev)}
                    >
                      {showPortalPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="field field--full">
                  <label>Date of Birth (on college record)</label>
                  <div className="dob-grid">
                    <select
                      aria-label="Birth day"
                      value={dobDay}
                      onChange={(e) => setDobDay(e.target.value)}
                    >
                      {Array.from({ length: 31 }, (_, i) => String(i + 1)).map(
                        (d) => (
                          <option key={d} value={d}>
                            Day {d}
                          </option>
                        )
                      )}
                    </select>
                    <select
                      aria-label="Birth month"
                      value={dobMonth}
                      onChange={(e) => setDobMonth(e.target.value)}
                    >
                      {Array.from({ length: 12 }, (_, i) => String(i + 1)).map(
                        (m) => (
                          <option key={m} value={m}>
                            Month {m}
                          </option>
                        )
                      )}
                    </select>
                    <select
                      aria-label="Birth year"
                      value={dobYear}
                      onChange={(e) => setDobYear(e.target.value)}
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="field field--full">
                <button
                  type="button"
                  className="link sa-inline-toggle"
                  onClick={() => setShowPaths((p) => !p)}
                >
                  {showPaths
                    ? "Hide custom portal paths"
                    : "Custom timetable / attendance path"}
                </button>
              </div>

              {showPaths && (
                <>
                  <div className="field field--full">
                    <label htmlFor="ttl-path">Timetable path</label>
                    <input
                      id="ttl-path"
                      type="text"
                      value={timetablePath}
                      onChange={(e) => setTimetablePath(e.target.value)}
                    />
                  </div>
                  <div className="field field--full">
                    <label htmlFor="att-path">Monthly attendance path</label>
                    <input
                      id="att-path"
                      type="text"
                      value={attendancePath}
                      onChange={(e) => setAttendancePath(e.target.value)}
                    />
                  </div>
                </>
              )}

              {syncError && (
                <div role="alert" className="sa-form__alert">
                  {syncError}
                </div>
              )}

              {syncNotice && (
                <div role="status" className="sa-form__ok">
                  {syncNotice}
                </div>
              )}

              <div className="btn-row">
                <button
                  type="submit"
                  disabled={syncing}
                  className="btn btn--primary sa-btn-full"
                >
                  <RefreshCw ref={syncIconRef} size={16} aria-hidden="true" />
                  {syncing
                    ? "Connecting to college portal..."
                    : snapshot
                      ? "Refresh routine & attendance"
                      : "Fetch routine & attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="workspace-list-col">
          {storageError && (
            <div role="alert" className="sa-form__alert">
              {storageError}
            </div>
          )}

          {loadingSaved ? (
            <div className="card">
              <p className="muted">Loading saved portal routine...</p>
            </div>
          ) : !snapshot ? (
            <div className="card stack-4">
              <h2>Ready to pull your college routine</h2>
              <p className="muted">
                Select your college, enter your roll number, student name, and
                portal password or birth date on the left, then click{" "}
                <strong>Fetch routine &amp; attendance</strong>.
              </p>
              <ul className="rows rows--spec">
                <li>
                  <span className="rows__name">Daily Routine</span>
                  <span className="rows__value">
                    Period slots, faculty names, section, and room numbers
                  </span>
                </li>
                <li>
                  <span className="rows__name">Monthly Attendance</span>
                  <span className="rows__value">
                    Theory, Tutorial, and Practical totals with percentages
                  </span>
                </li>
              </ul>
            </div>
          ) : (
            <>
              <div ref={summaryCardRef} className="card stack-4">
                <div className="workspace-list-head">
                  <div>
                    <p className="t-label muted">Student summary</p>
                    <h2>
                      {snapshot.profile.name} · {snapshot.profile.collegeRollNo}
                    </h2>
                    <p className="t-small muted">
                      {snapshot.profile.course}
                      {snapshot.profile.part
                        ? ` · Part ${snapshot.profile.part}`
                        : ""}
                      {snapshot.profile.semester
                        ? ` · Sem ${snapshot.profile.semester}`
                        : ""}
                      {snapshot.profile.examRollNo
                        ? ` · Exam Roll ${snapshot.profile.examRollNo}`
                        : ""}
                    </p>
                  </div>
                  <span className="schedule-chip mono">
                    Synced {formatSyncTime(snapshot.syncedAt)}
                  </span>
                </div>

                <div className="portal-kpi-grid">
                  <div className="portal-kpi">
                    <span className="t-label muted">Overall Attendance</span>
                    <strong
                      data-gsap-count=""
                      data-gsap-target={String(
                        snapshot.attendanceSummary.percentIncludingMedical
                      )}
                      data-gsap-decimals="2"
                      data-gsap-suffix="%"
                      className={`portal-kpi__val portal-kpi__val--${attendanceTone(
                        snapshot.attendanceSummary.percentIncludingMedical
                      )}`}
                    >
                      {snapshot.attendanceSummary.percentIncludingMedical}%
                    </strong>
                    <span className="t-small muted">
                      {snapshot.attendanceSummary.totalAttended} /{" "}
                      {snapshot.attendanceSummary.totalDelivered} lectures
                    </span>
                  </div>
                  <div className="portal-kpi">
                    <span className="t-label muted">Weekly Classes</span>
                    <strong
                      data-gsap-count=""
                      data-gsap-target={String(snapshot.timetable.length)}
                      data-gsap-decimals="0"
                      data-gsap-suffix=""
                      className="portal-kpi__val"
                    >
                      {snapshot.timetable.length}
                    </strong>
                    <span className="t-small muted">
                      Scheduled across weekdays
                    </span>
                  </div>
                  <div className="portal-kpi">
                    <span className="t-label muted">Practical Classes</span>
                    <strong
                      data-gsap-count={practicalTotals.count > 0 ? "" : undefined}
                      data-gsap-target={
                        practicalTotals.count > 0
                          ? String(practicalTotals.pct)
                          : undefined
                      }
                      data-gsap-decimals={practicalTotals.count > 0 ? "2" : undefined}
                      data-gsap-suffix={practicalTotals.count > 0 ? "%" : undefined}
                      className="portal-kpi__val"
                    >
                      {practicalTotals.count > 0
                        ? `${practicalTotals.pct}%`
                        : "—"}
                    </strong>
                    <span className="t-small muted">
                      {practicalTotals.count > 0
                        ? `${practicalTotals.attended} / ${practicalTotals.held} sessions`
                        : "No practical rows reported"}
                    </span>
                  </div>
                </div>

                <div
                  className="tabs"
                  role="tablist"
                  aria-label="Portal workspace views"
                >
                  <button
                    type="button"
                    role="tab"
                    className="tab"
                    aria-selected={activeTab === "daily"}
                    onClick={() => setActiveTab("daily")}
                  >
                    Daily routine ({snapshot.timetable.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className="tab"
                    aria-selected={activeTab === "weekly"}
                    onClick={() => setActiveTab("weekly")}
                  >
                    Full week
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className="tab"
                    aria-selected={activeTab === "attendance"}
                    onClick={() => setActiveTab("attendance")}
                  >
                    Monthly attendance ({snapshot.attendance.length})
                  </button>
                </div>
              </div>

              <div ref={tabPanelRef} className="portal-tab-panel">
                {activeTab === "daily" && (
                  <div className="card stack-5">
                  <div className="workspace-list-head">
                    <div className="day-pill-row" role="group" aria-label="Weekday">
                      {availableDays.map((day) => (
                        <button
                          key={day}
                          type="button"
                          className={`day-pill${
                            selectedDay === day ? " is-active" : ""
                          }`}
                          onClick={() => setSelectedDay(day)}
                        >
                          {day.slice(0, 3)}
                        </button>
                      ))}
                      <button
                        type="button"
                        className={`day-pill${
                          selectedDay === "all" ? " is-active" : ""
                        }`}
                        onClick={() => setSelectedDay("all")}
                      >
                        All
                      </button>
                    </div>

                    <input
                      type="search"
                      className="portal-search-input"
                      placeholder="Filter paper, teacher, or room..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  {filteredDailyRows.length === 0 ? (
                    <p className="muted">
                      No classes scheduled for{" "}
                      {selectedDay === "all" ? "your search" : selectedDay}.
                    </p>
                  ) : (
                    <ul className="portal-class-list">
                      {filteredDailyRows.map((row) => (
                        <li
                          key={`${row.srNo}-${row.day}-${row.period}-${row.paperId}`}
                          className="portal-class-row"
                        >
                          <div className="portal-class-row__time">
                            <span className="schedule-chip schedule-chip--accent mono">
                              {row.day}
                            </span>
                            <span className="t-small mono muted">
                              {row.period}
                            </span>
                          </div>

                          <div className="portal-class-row__main">
                            <strong>{row.paperName}</strong>
                            <span className="t-small muted">
                              {row.facultyName} · Paper {row.paperId}
                            </span>
                          </div>

                          <div className="portal-class-row__meta">
                            <span className="schedule-chip">
                              Room {row.roomName}
                            </span>
                            {row.section &&
                              row.section.toUpperCase() !== "NILL" && (
                                <span className="schedule-chip">
                                  Sec {row.section}
                                </span>
                              )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {activeTab === "weekly" && (
                <div className="card stack-4">
                  <div className="workspace-list-head">
                    <h2>Full Week Timetable</h2>
                    <input
                      type="search"
                      className="portal-search-input"
                      placeholder="Filter week schedule..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>

                  <div className="portal-table-wrap">
                    <table className="portal-table">
                      <thead>
                        <tr>
                          <th>Day</th>
                          <th>Period</th>
                          <th>Paper Name</th>
                          <th>Paper ID</th>
                          <th>Faculty</th>
                          <th>Sec</th>
                          <th>Room</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredWeeklyRows.map((row) => (
                          <tr
                            key={`wk-${row.srNo}-${row.day}-${row.period}-${row.paperId}`}
                          >
                            <td>{row.day}</td>
                            <td className="mono">{row.period}</td>
                            <td>{row.paperName}</td>
                            <td className="mono">{row.paperId}</td>
                            <td>{row.facultyName}</td>
                            <td>{row.section}</td>
                            <td className="mono">{row.roomName}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeTab === "attendance" && (
                <div className="stack-5">
                  <div className="card stack-4">
                    <h2>Cumulative Standing by Paper</h2>
                    <div className="portal-table-wrap">
                      <table className="portal-table">
                        <thead>
                          <tr>
                            <th>Paper</th>
                            <th>Type</th>
                            <th>Faculty</th>
                            <th>Held</th>
                            <th>Attended</th>
                            <th>Percent</th>
                          </tr>
                        </thead>
                        <tbody>
                          {subjectSummaries.map((item) => (
                            <tr key={item.key}>
                              <td>
                                <div>{item.paperName}</div>
                                <div className="t-small mono muted">
                                  {item.paperCode}
                                </div>
                              </td>
                              <td className="mono">{item.paperType}</td>
                              <td>{item.facultyName}</td>
                              <td className="mono">{item.held}</td>
                              <td className="mono">{item.attended}</td>
                              <td>
                                <span
                                  className={`schedule-chip portal-pct--${attendanceTone(
                                    item.percent
                                  )}`}
                                >
                                  {item.percent}%
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="card stack-4">
                    <div className="workspace-list-head">
                      <h2>Month-by-Month Log</h2>
                      <div className="schedule-row__actions">
                        <select
                          aria-label="Filter month"
                          className="portal-filter-select"
                          value={monthFilter}
                          onChange={(e) => setMonthFilter(e.target.value)}
                        >
                          <option value="all">All months</option>
                          {availableMonths.map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label="Filter paper type"
                          className="portal-filter-select"
                          value={paperTypeFilter}
                          onChange={(e) => setPaperTypeFilter(e.target.value)}
                        >
                          <option value="all">All types</option>
                          <option value="TE">Theory (TE)</option>
                          <option value="TU">Tutorial (TU)</option>
                          <option value="PE">Practical (PE)</option>
                        </select>
                      </div>
                    </div>

                    <div className="portal-table-wrap">
                      <table className="portal-table">
                        <thead>
                          <tr>
                            <th>Month</th>
                            <th>Paper</th>
                            <th>Type</th>
                            <th>Faculty</th>
                            <th>Held</th>
                            <th>Attended</th>
                            <th>Benefit</th>
                            <th>Final</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAttendanceRows.map((row) => (
                            <tr
                              key={`att-${row.srNo}-${row.paperCode}-${row.paperType}-${row.month}`}
                            >
                              <td>{row.month}</td>
                              <td>{row.paperName}</td>
                              <td className="mono">{row.paperType}</td>
                              <td>{row.facultyName}</td>
                              <td className="mono">{row.lecturesHeld}</td>
                              <td className="mono">{row.lecturesAttended}</td>
                              <td className="mono">{row.totalBenefit}</td>
                              <td className="mono">
                                {row.finalAttended} / {row.finalHeld}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
