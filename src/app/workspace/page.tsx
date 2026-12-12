"use client";

import { AuthCard } from "@/components/AuthCard";
import { AuthProvider, useAuth } from "@/components/AuthProvider";
import { PortalWorkspace } from "@/components/PortalWorkspace";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";

function WorkspaceContent() {
  const { user, loading, configError } = useAuth();

  return (
    <>
      <SiteHeader currentRoute="workspace" />

      <main id="top">
        {configError ? (
          <div className="wrap workspace-shell">
            <div className="card">
              <h1>Authentication Setup Required</h1>
              <p className="muted">
                Sign-in configuration is missing in this environment.
              </p>
            </div>
          </div>
        ) : loading ? (
          <div className="wrap workspace-shell">
            <div className="card">
              <p className="muted">Checking signed-in session...</p>
            </div>
          </div>
        ) : !user ? (
          <AuthCard />
        ) : (
          <PortalWorkspace user={user} />
        )}
      </main>

      <SiteFooter currentRoute="workspace" />
    </>
  );
}

export default function WorkspacePage() {
  return (
    <AuthProvider>
      <WorkspaceContent />
    </AuthProvider>
  );
}
