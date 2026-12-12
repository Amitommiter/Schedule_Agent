import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export default function TermsPage() {
  return (
    <>
      <SiteHeader currentRoute="terms" />

      <main id="top">
        <div className="wrap workspace-shell">
          <div className="stack-5 measure">
            <p className="t-label muted">Terms</p>
            <h1>Schedule Agent portal usage terms</h1>
            <p className="t-lead">
              Schedule Agent is an independent student companion for viewing your
              own daily college timetable and monthly attendance in a cleaner
              layout.
            </p>
            <p>
              You should only enter student credentials belonging to your own
              college account. Class timings, room allocations, and attendance
              counts remain governed by your official college portal records.
            </p>
            <div>
              <a className="link" href="/workspace">
                Open portal workspace
              </a>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter currentRoute="terms" />
    </>
  );
}
