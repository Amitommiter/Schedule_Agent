import type { CSSProperties } from "react";

export function BrandLogo({ href = "/#top" }: { href?: string }) {
  return (
    <a className="nav__logo" href={href}>
      <span className="mark" data-mark="ring" aria-hidden="true" />
      Schedule Agent
    </a>
  );
}

export function ArrowGlyph() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  );
}

export function NavMenuCardPreview({
  kind,
}: {
  kind: "toggles" | "notify" | "checklist";
}) {
  if (kind === "toggles") {
    return (
      <div
        className="panel"
        data-fx="silk-folds"
        data-fx-seed="101"
        data-fx-params='{"drift":0}'
      >
        <div className="stage stage--fade-br">
          <div
            className="at-corner"
            style={{ "--ax": "24px", "--ay": "24px" } as CSSProperties}
          >
            <div className="ui ui-panel ui-toggles" data-ui="toggles">
              <div className="ui-head">
                <div className="ui-title">Account sign-in</div>
                <span className="ui-spacer" />
                <div className="ui-meta" data-tg-count="">
                  2 modes ready
                </div>
              </div>
              <ul className="ui-toggles__list">
                <li className="ui-tg">
                  <span className="ui-tg__text">
                    <span className="ui-tg__label">Google or Email</span>
                    <span className="ui-tg__sub">Sign in first</span>
                  </span>
                  <span className="ui-switch is-on" aria-hidden="true">
                    <i />
                  </span>
                </li>
                <li className="ui-tg">
                  <span className="ui-tg__text">
                    <span className="ui-tg__label">College credentials</span>
                    <span className="ui-tg__sub">Roll no., name, password</span>
                  </span>
                  <span className="ui-switch is-on" aria-hidden="true">
                    <i />
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "notify") {
    return (
      <div
        className="panel"
        data-fx="silk-folds"
        data-fx-seed="102"
        data-fx-params='{"drift":0}'
      >
        <div className="stage stage--fade-br">
          <div
            className="at-corner"
            style={{ "--ax": "24px", "--ay": "24px" } as CSSProperties}
          >
            <div className="ui ui-notify" data-ui="notify">
              <ul className="ui-notify__list" data-notify-list="">
                <li className="ui-note">
                  <span className="ui-agent ui-note__av" aria-hidden="true" />
                  <span className="ui-note__text">
                    <span className="ui-note__title">
                      Daily routine ready <time>now</time>
                    </span>
                    <span className="ui-note__body">
                      Monday P3 History in Room T-03
                    </span>
                  </span>
                </li>
                <li className="ui-note">
                  <span className="ui-avatar ui-note__av" data-tone="3">
                    AT
                  </span>
                  <span className="ui-note__text">
                    <span className="ui-note__title">
                      Monthly report synced <time>1m</time>
                    </span>
                    <span className="ui-note__body">
                      Theory, Tutorial, and Practical rows
                    </span>
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="panel"
      data-fx="silk-folds"
      data-fx-seed="103"
      data-fx-params='{"drift":0}'
    >
      <div className="stage stage--fade-br">
        <div
          className="at-corner"
          style={{ "--ax": "24px", "--ay": "24px" } as CSSProperties}
        >
          <div className="ui ui-panel ui-checks" data-ui="checklist">
            <div className="ui-checks__head">
              <div className="ui-title">Supported DU portals</div>
              <span className="ui-spacer" />
              <div className="ui-meta" data-checks-count="">
                12+ colleges
              </div>
            </div>
            <div className="ui-checks__bar">
              <i data-checks-bar="" style={{ "--k": "0.85" } as CSSProperties} />
            </div>
            <ul className="ui-checks__list">
              <li className="ui-check is-done">
                <span className="ui-check__box">
                  <svg viewBox="0 0 16 16">
                    <path d="m4.5 8.2 2.3 2.3 4.7-5" />
                  </svg>
                </span>
                <span className="ui-check__label">Password and DOB login</span>
              </li>
              <li className="ui-check is-done">
                <span className="ui-check__box">
                  <svg viewBox="0 0 16 16">
                    <path d="m4.5 8.2 2.3 2.3 4.7-5" />
                  </svg>
                </span>
                <span className="ui-check__label">Custom college hosts</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SiteHeader({
  currentRoute = "home",
}: {
  currentRoute?: "home" | "workspace" | "privacy" | "terms";
}) {
  const isHome = currentRoute === "home";
  const prefix = isHome ? "" : "/";

  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Skip to content
        </a>
        <BrandLogo href={isHome ? "#top" : "/"} />
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <a className="nav__link" href={`${prefix}#features`}>
              Features{" "}
              <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                <path
                  d="M3 4.5l3 3 3-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
            <div className="nav__menu">
              <div className="wrap grid">
                <a className="menu-card span-4" href={`${prefix}#features`}>
                  <NavMenuCardPreview kind="toggles" />
                  <span className="t-card">Multi-college portal sync</span>
                  <span className="t-small muted">
                    Select any supported DU college or custom portal host
                  </span>
                </a>
                <a className="menu-card span-4" href={`${prefix}#preview`}>
                  <NavMenuCardPreview kind="notify" />
                  <span className="t-card">Daily timetable view</span>
                  <span className="t-small muted">
                    See teacher, paper code, period time, section, and room
                  </span>
                </a>
                <a className="menu-card span-4" href={`${prefix}#workflow`}>
                  <NavMenuCardPreview kind="checklist" />
                  <span className="t-card">Monthly attendance</span>
                  <span className="t-small muted">
                    Inspect Theory, Tutorial, and Practical percentages
                  </span>
                </a>
              </div>
            </div>
          </div>
          <div className="nav__item">
            <a className="nav__link" href={`${prefix}#preview`}>
              Preview
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href={`${prefix}#workflow`}>
              Workflow
            </a>
          </div>
          <div className="nav__item">
            <a className="nav__link" href={`${prefix}#faq`}>
              Questions
            </a>
          </div>
        </nav>

        <div className="nav__actions">
          <a
            className="nav__link"
            href="/workspace"
            aria-current={currentRoute === "workspace" ? "page" : undefined}
          >
            Sign in
          </a>
          <a className="btn btn--primary" href="/workspace">
            Open portal
          </a>
        </div>

        <button
          className="nav__toggle"
          type="button"
          aria-expanded="false"
          aria-label="Menu"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </header>
  );
}

export function SiteFooter({
  currentRoute = "home",
}: {
  currentRoute?: "home" | "workspace" | "privacy" | "terms";
}) {
  const isHome = currentRoute === "home";
  const prefix = isHome ? "" : "/";

  return (
    <footer
      className="footer closing footer--dark"
      id="contact"
      aria-labelledby="close-h"
    >
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">Check your routine</h2>
            <p>
              Sign in with Google or Email, pick your DU college portal, and pull
              your daily class timetable and monthly attendance in one step.
            </p>
          </div>
          <a className="btn btn--primary btn--xl btn--wide" href="/workspace">
            Open portal
            <ArrowGlyph />
          </a>
        </div>

        <div className="closing__links">
          <div className="grid">
            <div className="span-4 stack-4">
              <BrandLogo href={isHome ? "#top" : "/"} />
              <p className="footer__lede">
                Daily class schedules, faculty rooms, and monthly attendance for
                University of Delhi students.
              </p>
            </div>
            <div className="span-2 footer__col">
              <h3>Overview</h3>
              <ul>
                <li>
                  <a href={`${prefix}#preview`}>Schedule preview</a>
                </li>
                <li>
                  <a href={`${prefix}#features`}>Features</a>
                </li>
                <li>
                  <a href={`${prefix}#workflow`}>How it works</a>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Account</h3>
              <ul>
                <li>
                  <a href="/workspace">Sign in</a>
                </li>
                <li>
                  <a href="/workspace?mode=signup">Create account</a>
                </li>
                <li>
                  <a href={`${prefix}#faq`}>Questions</a>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Colleges</h3>
              <ul>
                <li>
                  <a href={`${prefix}#features`}>Supported portals</a>
                </li>
                <li>
                  <a href={`${prefix}#workflow`}>Custom host option</a>
                </li>
                <li>
                  <a href={`${prefix}#statement`}>Privacy notes</a>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Legal</h3>
              <ul>
                <li>
                  <a href="/privacy">Privacy</a>
                </li>
                <li>
                  <a href="/terms">Terms</a>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>
              &copy; 2026 Schedule Agent &nbsp;{" "}
              <a href="/privacy">Privacy</a> &nbsp;{" "}
              <a href="/terms">Terms</a>
            </span>
            <div className="socials" />
            <span className="credits">
              Built for University of Delhi student portal schedules and
              attendance.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
