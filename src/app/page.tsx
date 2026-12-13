import type { CSSProperties } from "react";
import { HomeGsapMotion } from "@/components/HomeGsapMotion";
import {
  AuthTogglesFragment,
  RulesChecklistFragment,
  ScheduleCalendarFragment,
  ScheduleSearchFragment,
  ScheduleWindowFragment,
  StatusNotifyFragment,
} from "@/components/LandingFragments";
import { ArrowGlyph, SiteFooter, SiteHeader } from "@/components/SiteChrome";

const WORKFLOW_DIAGRAM = JSON.stringify({
  layout: "lanes",
  alt: "Signed-in student links a DU college portal to fetch daily classes and monthly attendance.",
  input: {
    label: "Account",
    icon: "ui:lock",
    sub: "Sign in",
    kindCompact: "pill",
  },
  core: {
    label: "Portal",
    icon: "ui:clock",
    tone: "accent",
    kindCompact: "core-pill",
  },
  lanes: [
    {
      label: "Login",
      icon: "ui:check",
      done: true,
      sub: "Roll + pass",
      kindCompact: "pill",
    },
    {
      label: "Routine",
      icon: "ui:calendar",
      done: true,
      sub: "Rooms",
      kindCompact: "pill",
    },
    {
      label: "Attendance",
      icon: "ui:bell",
      done: true,
      sub: "Monthly",
      kindCompact: "pill",
    },
  ],
});

export default function HomePage() {
  return (
    <>
      <SiteHeader currentRoute="home" />

      <main id="top">
        <section
          className="hero hero--split"
          data-enter=""
          aria-labelledby="hero-h"
        >
          <div className="wrap">
            <div className="hero-text grid hero-split">
              <div className="hero-copy span-5">
                <h1 id="hero-h">Class schedule for DU college students</h1>
                <p className="hero__lead">
                  Sign in with Google or Email, pick your Delhi University
                  college, enter your roll number, name, and portal login, and
                  pull your weekly classes, room numbers, and monthly
                  attendance.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="/workspace">
                    Open portal
                    <ArrowGlyph />
                  </a>
                  <a className="btn btn--secondary" href="#preview">
                    Preview schedule
                  </a>
                </div>
                <dl className="hero-facts">
                  <div>
                    <dt>Colleges</dt>
                    <dd>12 DU portals + custom</dd>
                  </div>
                  <div>
                    <dt>Timetable</dt>
                    <dd>Period, faculty &amp; room</dd>
                  </div>
                  <div>
                    <dt>Attendance</dt>
                    <dd>Monthly &amp; practical</dd>
                  </div>
                </dl>
              </div>

              <div
                className="hero-visual frame span-6 start-7"
                data-fx="gradient-mesh"
                data-fx-seed="42"
              >
                <div className="stage stage--fade-br">
                  <div
                    className="at-corner to-edge"
                    style={{ "--ax": "40px", "--ay": "48px" } as CSSProperties}
                    data-ui-loop=""
                  >
                    <ScheduleWindowFragment rowsCount={8} showSidebar={true} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="section"
          id="preview"
          aria-labelledby="preview-h"
        >
          <div className="wrap">
            <div className="grid grid--top">
              <h2 id="preview-h" className="span-5">
                College timetable beside monthly attendance
              </h2>
              <div className="span-6 start-7 stack-4">
                <p className="t-lead">
                  See today&apos;s lectures ordered by period with faculty
                  names, sections, and classroom numbers beside your monthly
                  attendance breakdown.
                </p>
                <a className="link" href="/workspace">
                  Open student workspace
                </a>
              </div>
            </div>

            <div
              className="ui app fill"
              role="img"
              aria-label="Schedule Agent workspace preview showing weekday periods beside attendance highlights"
              data-ui-pause-host=""
            >
              <div className="app__pane app__pane--list">
                <ScheduleWindowFragment rowsCount={10} showSidebar={true} />
              </div>
              <div className="app__pane app__pane--open" data-ui-loop="">
                <ScheduleCalendarFragment />
              </div>
            </div>
          </div>
        </section>

        <section
          className="section g2"
          id="features"
          aria-labelledby="features-h"
        >
          <div className="wrap">
            <div className="group">
              <div className="section-head">
                <h2 id="features-h">
                  Built for DU college portals.{" "}
                  <span className="muted">
                    Twelve colleges and custom hosts.
                  </span>
                </h2>
              </div>
              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>College password or birth-date sign-in</h3>
                  <p>
                    Connects to Aryabhatta, ARSD, DCAC, Hindu, Gargi, Maitreyi,
                    Deshbandhu, and custom portals.
                  </p>
                  <div
                    className="panel"
                    data-fx="silk-folds"
                    data-fx-seed="21"
                    data-fx-params='{"drift":0}'
                  >
                    <div className="stage stage--fade-b">
                      <div
                        className="at-right to-edge"
                        style={
                          {
                            "--ax": "32px",
                            "--ay": "44px",
                            "--ay-sm": "20px",
                          } as CSSProperties
                        }
                        data-ui-loop=""
                      >
                        <AuthTogglesFragment />
                      </div>
                    </div>
                  </div>
                </article>

                <article className="card card--row card--open span-6">
                  <h3>Monthly attendance for Theory and Lab</h3>
                  <p>
                    Gathers monthly Theory, Tutorial, and Practical attendance
                    tables into one subject view.
                  </p>
                  <div
                    className="panel"
                    data-fx="silk-folds"
                    data-fx-seed="22"
                    data-fx-params='{"drift":0}'
                  >
                    <div className="stage stage--fade-b">
                      <div
                        className="at-rise fit"
                        style={
                          {
                            "--fit-max": "400px",
                            "--ax": "max(24px, 50% - 200px)",
                            "--ay": "calc(100% - 220px)",
                            "--ay-sm": "20px",
                          } as CSSProperties
                        }
                      >
                        <StatusNotifyFragment />
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>

            <div className="group">
              <div className="grid">
                <article className="card card--row card--open span-6">
                  <h3>Filter timetable by weekday or room</h3>
                  <p>
                    Inspect Monday through Saturday periods by subject or
                    faculty without nested portal menus.
                  </p>
                  <div
                    className="panel"
                    data-fx="silk-folds"
                    data-fx-seed="23"
                    data-fx-params='{"drift":0}'
                  >
                    <div className="stage stage--fade-b">
                      <div
                        className="at-rise fit to-edge"
                        style={
                          {
                            "--fit-max": "400px",
                            "--ax": "max(24px, 50% - 200px)",
                            "--ay": "40px",
                            "--ay-sm": "20px",
                          } as CSSProperties
                        }
                      >
                        <ScheduleSearchFragment />
                      </div>
                    </div>
                  </div>
                </article>

                <article className="card card--row card--open span-6">
                  <h3>Every college timetable column in one workspace</h3>
                  <p>
                    Displays paper IDs, teachers, section tags, lecture rooms,
                    and monthly counts side by side.
                  </p>
                  <div
                    className="panel"
                    data-fx="silk-folds"
                    data-fx-seed="24"
                    data-fx-params='{"drift":0}'
                  >
                    <div className="stage stage--fade-b">
                      <div
                        className="at-rise fit to-edge"
                        style={
                          {
                            "--fit-max": "380px",
                            "--ax": "max(24px, 50% - 190px)",
                            "--ay": "40px",
                            "--ay-sm": "20px",
                          } as CSSProperties
                        }
                      >
                        <RulesChecklistFragment />
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section
          className="section"
          id="workflow"
          aria-labelledby="workflow-h"
        >
          <div className="wrap grid grid--top fill">
            <div className="span-5 split-col">
              <h2 id="workflow-h">Three inputs load your college timetable</h2>
              <p className="t-lead">
                Authenticate first, pick your college, and enter your roll
                number, student name, and college password or birth date.
              </p>
              <p>
                Schedule Agent connects to your official college portal, reads
                the unmapped weekly timetable and monthly attendance sheets, and
                formats them for quick daily review without retaining your
                portal password.
              </p>
              <div className="split-col__end stack-4">
                <ul className="rows rows--spec">
                  <li>
                    <span className="rows__name">Account sign-in</span>
                    <span className="rows__value">Google or Email</span>
                  </li>
                  <li>
                    <span className="rows__name">Portal coverage</span>
                    <span className="rows__value">12 DU colleges + custom</span>
                  </li>
                  <li>
                    <span className="rows__name">Password handling</span>
                    <span className="rows__value">Never saved</span>
                  </li>
                </ul>
                <a className="link" href="/workspace">
                  Sign in to link a college portal
                </a>
              </div>
            </div>

            <div className="frame frame--split frame--fill span-6 start-7" data-ui-loop="">
              <div className="dg" data-diagram={WORKFLOW_DIAGRAM} />
            </div>
          </div>
        </section>

        <section
          className="section statement bg-dots"
          id="statement"
          data-moment="word-highlight"
          aria-label="Multi-college portal design"
        >
          <div className="wrap">
            <p className="t-label">Multi-college portal</p>
            <p className="mo-wh__text">
              One workspace pulls your <strong>college</strong> routine,
              teacher names, classroom numbers, and monthly attendance directly
              from official student portals.
            </p>
          </div>
        </section>

        <section className="section" id="faq" aria-labelledby="faq-h">
          <div className="wrap grid grid--top">
            <div className="span-5 stack-4">
              <h2 id="faq-h">Questions about college student portals</h2>
              <div className="faq__icon-row">
                <span className="faq__visual-badge" title="Daily schedule">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="4" y="5" width="16" height="15" rx="2" />
                    <path d="M8 3v4M16 3v4M4 10h16" />
                  </svg>
                </span>
                <span className="faq__visual-badge" title="Monthly attendance">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <span className="faq__visual-badge" title="Password protection">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                </span>
              </div>
              <p className="t-small">
                Daily periods, faculty room numbers, and monthly attendance across
                supported DU portals without saving college passwords.
              </p>
            </div>
            <div className="faq span-6 start-7">
              <div className="faq__item">
                <h3>Which Delhi University colleges work here?</h3>
                <p>
                  Built-in presets cover Aryabhatta, ARSD, DCAC, Maharaja
                  Agrasen, Deshbandhu, Gargi, Hindu, JDM, Maitreyi, Mata Sundri,
                  PGDAV Eve, and Zakir Husain Eve, plus custom hosts.
                </p>
              </div>
              <div className="faq__item">
                <h3>What college details do I enter after signing in?</h3>
                <p>
                  Enter your college roll number, student name, and either your
                  college password or birth date depending on your portal.
                </p>
              </div>
              <div className="faq__item">
                <h3>Are my college passwords stored anywhere?</h3>
                <p>
                  No. Your password or date of birth is used only during live
                  sync to fetch your timetable and attendance.
                </p>
              </div>
              <div className="faq__item">
                <h3>Why does Practical attendance show alongside Theory?</h3>
                <p>
                  Colleges separate Practical counts from Theory and Tutorial
                  rows, so both reports are fetched and merged per subject.
                </p>
              </div>
              <div className="faq__item">
                <h3>Can I set custom college timetable paths?</h3>
                <p>
                  Yes. Expand custom path options inside the workspace to
                  customize timetable or monthly attendance paths.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter currentRoute="home" />
      <HomeGsapMotion />
    </>
  );
}
