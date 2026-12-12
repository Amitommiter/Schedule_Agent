/* eslint-disable @next/next/no-html-link-for-pages */
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader currentRoute="privacy" />

      <main id="top">
        <div className="wrap workspace-shell">
          <div className="stack-5 measure">
            <p className="t-label muted">Privacy</p>
            <h1>How your student credentials and schedule are handled</h1>
            <p className="t-lead">
              You sign in first with Email and Password or Google before loading
              any college portal data.
            </p>
            <p>
              When you sync your timetable and monthly attendance, your college
              roll number, student name, and college password or date of birth
              are sent only to your selected college portal over HTTPS during that
              sync session.
            </p>
            <p>
              College passwords and dates of birth are never written to saved
              account history. Only your fetched class timetable, faculty names,
              room assignments, and monthly attendance counts stay tied to your
              signed-in account until you clear or overwrite them.
            </p>
            <div>
              <a className="link" href="/">
                Back to overview
              </a>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter currentRoute="privacy" />
    </>
  );
}
