import type { CSSProperties } from "react";

const SCHEDULE_ROWS = [
  {
    initials: "SK",
    tone: "1",
    who: "History of India",
    sub: "P3 · 10:30 AM · Room T-03",
    status: "Monday",
    variant: "open",
    age: "S. Kumar",
  },
  {
    initials: "NJ",
    tone: "3",
    who: "Hindi Bhasha",
    sub: "P5 · 12:30 PM · Room R-09",
    status: "Monday",
    variant: "open",
    age: "N. Singhani",
  },
  {
    initials: "DS",
    tone: "4",
    who: "Political Theory",
    sub: "P6 · 01:30 PM · Room R-16",
    status: "Synced",
    variant: "you",
    age: "D. Singh",
  },
  {
    initials: "AS",
    tone: "2",
    who: "Public Admin",
    sub: "P7 · 02:30 PM · Room R-16",
    status: "Tuesday",
    variant: "open",
    age: "A. Saurabh",
  },
  {
    initials: "BA",
    tone: "5",
    who: "Business Comm",
    sub: "P6 · 01:30 PM · Room N-05",
    status: "Attended",
    variant: "done",
    age: "B. Agarwal",
  },
  {
    initials: "RT",
    tone: "3",
    who: "Hindi Lekhan",
    sub: "P2 · 09:30 AM · Sec B2 · N-12",
    status: "Attended",
    variant: "done",
    age: "R. Tyagi",
  },
  {
    initials: "KI",
    tone: "1",
    who: "Constitutional Values",
    sub: "P5 · 12:30 PM · Room N-02",
    status: "Wednesday",
    variant: "open",
    age: "Kiran",
  },
  {
    initials: "SK",
    tone: "4",
    who: "History Tutorial",
    sub: "P3 · 10:30 AM · Conf Room",
    status: "Attended",
    variant: "done",
    age: "S. Kumar",
  },
  {
    initials: "BA",
    tone: "2",
    who: "Business Comm",
    sub: "P6 · 01:30 PM · Room N-05",
    status: "Thursday",
    variant: "open",
    age: "B. Agarwal",
  },
  {
    initials: "AS",
    tone: "5",
    who: "Public Admin",
    sub: "P7 · 02:30 PM · Room R-16",
    status: "Attended",
    variant: "done",
    age: "A. Saurabh",
  },
] as const;

export function ScheduleWindowFragment({
  rowsCount = 6,
  showSidebar = true,
}: {
  rowsCount?: number;
  showSidebar?: boolean;
}) {
  const rows = SCHEDULE_ROWS.slice(0, rowsCount);

  return (
    <div
      className="ui ui-panel ui-win"
      data-ui="window"
      data-open="Monday"
      data-work="Synced"
      data-done="Attended"
    >
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="ui-win__crumb">
          <svg
            className="ui-brand"
            aria-hidden="true"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              fillRule="evenodd"
              d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 5.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z"
            />
          </svg>
          Routine <i>/</i> <b>Full Week</b>
        </span>
        <span className="ui-spacer" />
        <span className="ui-win__search" aria-hidden="true">
          <svg className="ui-icon" viewBox="0 0 16 16">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" />
          </svg>
          <span className="ui-win__ph">Filter</span>
          <span className="ui-kbd">/</span>
        </span>
      </div>
      <div className="ui-win__body">
        {showSidebar && (
          <nav className="ui-win__side" aria-hidden="true">
            <span className="ui-win__nav is-on">
              <svg className="ui-icon" viewBox="0 0 16 16">
                <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
                <path d="M5.5 2v3M10.5 2v3M2.5 7h11" />
              </svg>
              Weekly<em>28</em>
            </span>
            <span className="ui-win__nav">
              <svg className="ui-icon" viewBox="0 0 16 16">
                <circle cx="8" cy="8" r="5.5" />
                <path d="M8 5v3l2 1.5" />
              </svg>
              Today<em>6</em>
            </span>
            <span className="ui-win__nav">
              <svg className="ui-icon" viewBox="0 0 16 16">
                <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
              </svg>
              Attendance<em>69%</em>
            </span>
            <span className="ui-win__nav">
              <svg className="ui-icon" viewBox="0 0 16 16">
                <circle cx="8" cy="6" r="2.5" />
                <path d="M3.5 13.5c.6-2.3 2.4-3.5 4.5-3.5s3.9 1.2 4.5 3.5" />
              </svg>
              My Portal
            </span>
            <span className="ui-win__label">Paper Types</span>
            <span className="ui-win__nav">
              <span className="ui-win__hash">#</span>Theory
            </span>
            <span className="ui-win__nav">
              <span className="ui-win__hash">#</span>Tutorial
            </span>
          </nav>
        )}
        <div className="ui-win__main">
          <div className="ui-win__cols" aria-hidden="true">
            <span>Paper</span>
            <span>Time and room</span>
            <span>Day</span>
            <span>Faculty</span>
          </div>
          <ul className="ui-win__rows">
            {rows.map((row, idx) => (
              <li
                key={`${row.who}-${row.sub}-${idx}`}
                className="ui-win__row"
                data-row=""
              >
                <span className="ui-avatar" data-tone={row.tone}>
                  {row.initials}
                </span>
                <span className="ui-win__who">{row.who}</span>
                <span className="ui-win__sub">{row.sub}</span>
                <span
                  className={`ui-win__st${
                    row.variant === "you"
                      ? " is-you"
                      : row.variant === "done"
                        ? " is-done"
                        : ""
                  }`}
                  data-st=""
                >
                  {row.status}
                </span>
                <span className="ui-win__age">{row.age}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ScheduleCalendarFragment() {
  const days = [
    { label: "30", out: true },
    ...Array.from({ length: 31 }, (_, idx) => ({
      label: String(idx + 1),
      d: idx + 1,
      out: false,
    })),
    { label: "1", out: true },
    { label: "2", out: true },
    { label: "3", out: true },
  ];

  return (
    <div
      className="ui ui-panel ui-calendar"
      data-ui="calendar"
      data-start="14"
      data-end="18"
      data-month="Dec"
    >
      <div className="ui-cal__head">
        <div className="ui-cal__month">
          Academic Term <span>2026</span>
        </div>
        <span className="ui-spacer" />
        <span className="ui-chip ui-chip--plain ui-chip--ink" data-cal-range="">
          Mon – Fri
        </span>
        <span className="ui-cal__nav" aria-hidden="true">
          <svg className="ui-icon" viewBox="0 0 16 16">
            <path d="M10 4 6 8l4 4" />
          </svg>
        </span>
        <span className="ui-cal__nav" aria-hidden="true">
          <svg className="ui-icon" viewBox="0 0 16 16">
            <path d="m6 4 4 4-4 4" />
          </svg>
        </span>
      </div>
      <div className="ui-cal__dow" aria-hidden="true">
        <span>Mo</span>
        <span>Tu</span>
        <span>We</span>
        <span>Th</span>
        <span>Fr</span>
        <span>Sa</span>
        <span>Su</span>
      </div>
      <div className="ui-cal__days">
        {days.map((cell, index) => {
          const d = "d" in cell ? cell.d : undefined;
          const classes = ["ui-cal__d"];
          if (cell.out) classes.push("is-out");
          if (d === 12) classes.push("is-today");
          if (d === 14) classes.push("is-start");
          if (d === 15 || d === 16 || d === 17) classes.push("is-in");
          if (d === 18) classes.push("is-end", "is-mark");

          return (
            <span
              key={`${cell.label}-${index}`}
              className={classes.join(" ")}
              data-d={d}
            >
              <b>{cell.label}</b>
            </span>
          );
        })}
      </div>
      <div className="ui-cal__events">
        <div className="ui-cal__ev" data-ev="14">
          <span className="ui-cal__date">
            <b>14</b>
            <i>Mon</i>
          </span>
          <span className="ui-cal__evtext">
            <span className="ui-cal__evtitle">History of India · P3</span>
            <span className="ui-cal__evsub">10:30 AM · Conference Room</span>
          </span>
        </div>
        <div className="ui-cal__ev" data-ev="16">
          <span className="ui-cal__date">
            <b>16</b>
            <i>Wed</i>
          </span>
          <span className="ui-cal__evtext">
            <span className="ui-cal__evtitle">Hindi Lekhan · Sec B2</span>
            <span className="ui-cal__evsub">09:30 AM · Room N-12</span>
          </span>
        </div>
        <div className="ui-cal__ev" data-ev="18">
          <span className="ui-cal__date">
            <b>18</b>
            <i>Fri</i>
          </span>
          <span className="ui-cal__evtext">
            <span className="ui-cal__evtitle">Monthly Attendance Total</span>
            <span className="ui-cal__evsub">187 of 268 lectures · 69.78%</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function AuthTogglesFragment() {
  const items = [
    {
      label: "Google or Email sign-in",
      sub: "Sign in before linking a portal",
      on: true,
    },
    {
      label: "Multi-college selector",
      sub: "12 DU colleges ready plus custom host",
      on: true,
    },
    {
      label: "Password or Date of Birth",
      sub: "Detects your college login format",
      on: true,
    },
    {
      label: "Theory, Tutorial & Practical",
      sub: "Combines all paper types in one table",
      on: true,
    },
    {
      label: "Zero password retention",
      sub: "Portal passwords are never stored",
      on: false,
    },
  ];

  return (
    <div className="ui ui-panel ui-toggles" data-ui="toggles">
      <div className="ui-head">
        <svg className="ui-icon ui-toggles__ico" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 1.8 13 4v3.6c0 3-2.1 5.4-5 6.6-2.9-1.2-5-3.6-5-6.6V4z" />
          <path d="m5.8 8 1.6 1.6 3-3.2" />
        </svg>
        <div className="ui-title">Portal access options</div>
        <span className="ui-spacer" />
        <div className="ui-meta" data-tg-count="">
          4 of 5 on
        </div>
      </div>
      <ul className="ui-toggles__list">
        {items.map((item) => (
          <li key={item.label} className="ui-tg">
            <span className="ui-tg__text">
              <span className="ui-tg__label">{item.label}</span>
              <span className="ui-tg__sub">{item.sub}</span>
            </span>
            <button
              className={`ui-switch${item.on ? " is-on" : ""}`}
              type="button"
              role="switch"
              aria-checked={item.on}
              aria-label={item.label}
            >
              <i />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StatusNotifyFragment() {
  return (
    <div className="ui ui-notify" data-ui="notify">
      <ul className="ui-notify__list" data-notify-list="">
        <li className="ui-note">
          <span className="ui-agent ui-note__av" aria-hidden="true" />
          <span className="ui-note__text">
            <span className="ui-note__title">
              Weekly routine fetched <time>now</time>
            </span>
            <span className="ui-note__body">
              28 classes organized from Monday to Friday
            </span>
          </span>
          <span className="ui-btn ui-btn--sm ui-note__btn">View</span>
        </li>
        <li className="ui-note">
          <span className="ui-avatar ui-note__av" data-tone="5">
            ATT
          </span>
          <span className="ui-note__text">
            <span className="ui-note__title">
              Monthly attendance updated <time>1m</time>
            </span>
            <span className="ui-note__body">
              Aug to Nov rows with Practical counts included
            </span>
          </span>
        </li>
        <li className="ui-note">
          <span className="ui-note__ico">
            <svg className="ui-icon" viewBox="0 0 16 16">
              <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
            </svg>
          </span>
          <span className="ui-note__text">
            <span className="ui-note__title">
              Room and faculty matched <time>2m</time>
            </span>
            <span className="ui-note__body">
              Every period lists room, section, and teacher
            </span>
          </span>
        </li>
      </ul>
    </div>
  );
}

export function ScheduleSearchFragment() {
  return (
    <div className="ui ui-panel ui-search" data-ui="search">
      <div className="ui-search__field">
        <svg className="ui-icon" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="7" cy="7" r="4.5" />
          <path d="m10.5 10.5 3 3" />
        </svg>
        <span className="ui-search__q">
          <span data-search-q="">political theory</span>
          <i className="ui-search__caret" />
        </span>
        <kbd className="ui-search__kbd">Ctrl K</kbd>
      </div>
      <div className="ui-search__group">Matching classes</div>
      <ul className="ui-search__list" data-search-list="">
        <li className="ui-search__row is-sel">
          <span className="ui-search__ico">
            <svg className="ui-icon" viewBox="0 0 16 16">
              <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
              <path d="M5.5 2v3M10.5 2v3M2.5 7h11" />
            </svg>
          </span>
          <span className="ui-search__t">
            <b>Political</b> <b>Theory</b> · Mon P6
          </span>
          <span className="ui-search__m">Room R-16</span>
        </li>
        <li className="ui-search__row">
          <span className="ui-search__ico">
            <svg className="ui-icon" viewBox="0 0 16 16">
              <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
              <path d="M5.5 2v3M10.5 2v3M2.5 7h11" />
            </svg>
          </span>
          <span className="ui-search__t">
            <b>Political</b> <b>Theory</b> · Tue P8
          </span>
          <span className="ui-search__m">Room R-16</span>
        </li>
        <li className="ui-search__row">
          <span className="ui-search__ico">
            <svg className="ui-icon" viewBox="0 0 16 16">
              <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
            </svg>
          </span>
          <span className="ui-search__t">
            Attendance · <b>Political</b> <b>Theory</b>
          </span>
          <span className="ui-search__m">66.0%</span>
        </li>
      </ul>
      <div className="ui-search__foot">
        <span>
          <kbd>&uarr;</kbd>
          <kbd>&darr;</kbd> to move
        </span>
        <span>
          <kbd>Enter</kbd> to filter
        </span>
      </div>
    </div>
  );
}

export function RulesChecklistFragment() {
  const checks = [
    { label: "Paper ID and subject name", done: true },
    { label: "Assigned faculty member", done: true },
    { label: "Period timing and weekday", done: true },
    { label: "Classroom and section", done: true },
    { label: "Monthly Theory & Practical count", done: true },
  ];

  return (
    <div className="ui ui-panel ui-checks" data-ui="checklist">
      <div className="ui-checks__head">
        <div className="ui-title">Fetched schedule fields</div>
        <span className="ui-spacer" />
        <div className="ui-meta" data-checks-count="">
          5 of 5
        </div>
      </div>
      <div className="ui-checks__bar">
        <i data-checks-bar="" style={{ "--k": "1" } as CSSProperties} />
      </div>
      <ul className="ui-checks__list">
        {checks.map((item) => (
          <li
            key={item.label}
            className={`ui-check${item.done ? " is-done" : ""}`}
          >
            <span className="ui-check__box">
              <svg viewBox="0 0 16 16">
                <path d="m4.5 8.2 2.3 2.3 4.7-5" />
              </svg>
            </span>
            <span className="ui-check__label">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
