import { useState } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

interface Props {
  children: React.ReactNode;
}

const SIDEBAR_W = 228;
const NAVBAR_H  = 56;

export default function PageWrapper({ children }: Props) {
  /* Open by default — user can close it */
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "var(--bg)" }}>
      <Navbar
        sidebarOpen={sidebarOpen}
        onMenuToggle={() => setSidebarOpen((s) => !s)}
      />

      <div style={{ display: "flex", flex: 1 }}>
        {/* Sidebar */}
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          width={SIDEBAR_W}
          navbarHeight={NAVBAR_H}
        />

        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            style={{
              display: "none",
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.3)",
              zIndex: 99,
            }}
            className="mobile-overlay"
          />
        )}

        {/* Main content shifts right when sidebar is open */}
        <main
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "28px 32px",
            marginLeft: sidebarOpen ? SIDEBAR_W : 0,
            minHeight: `calc(100vh - ${NAVBAR_H}px)`,
            background: "var(--bg)",
            transition: "margin-left 0.22s ease",
          }}
        >
          <div className="page-enter" style={{ maxWidth: 1200, margin: "0 auto" }}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
