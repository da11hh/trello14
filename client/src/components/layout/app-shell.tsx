import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useIsMobile } from "@/hooks/use-mobile";
import Sidebar from "./sidebar";
import TopBar from "./top-bar";
import CommandPalette from "./command-palette";
import ErrorBoundary from "@/components/ui/error-boundary";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const isMobile = useIsMobile();
  const [location] = useLocation();

  // Close sidebar on mobile by default
  useEffect(() => {
    if (isMobile) {
      setIsSidebarOpen(false);
    } else {
      setIsSidebarOpen(true);
    }
  }, [isMobile]);

  // Close sidebar when navigating on mobile
  useEffect(() => {
    if (isMobile && isSidebarOpen) {
      setIsSidebarOpen(false);
    }
  }, [location, isMobile]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Command palette shortcut (Cmd+K or Ctrl+K)
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      }
      
      // Close sidebar with Escape on mobile when open
      if (e.key === "Escape" && isMobile && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isMobile, isSidebarOpen]);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Determine current view for TopBar
  const getCurrentView = () => {
    if (location.includes("/board/")) {
      return "kanban";
    }
    return "default";
  };

  const showViewSwitcher = location.includes("/board/") || location.includes("/database/");

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Backdrop for mobile */}
      {isMobile && isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 transition-transform duration-300 ease-in-out lg:relative lg:z-auto",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          !isSidebarOpen && !isMobile && "lg:w-16"
        )}
      >
        <Sidebar />
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TopBar */}
        <ErrorBoundary>
          <TopBar
            onToggleSidebar={toggleSidebar}
            currentView={getCurrentView()}
            onViewChange={(view) => {
              // Handle view changes if needed
              console.log("View changed to:", view);
            }}
            showViewSwitcher={showViewSwitcher}
          />
        </ErrorBoundary>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto bg-background">
          <ErrorBoundary
            fallback={({ error, resetError }) => (
              <div className="flex items-center justify-center min-h-[400px] p-4">
                <div className="w-full max-w-4xl bg-red-50 border border-red-200 rounded-lg p-6">
                  <div className="text-center space-y-4">
                    <h2 className="text-xl font-bold text-red-800">
                      🚨 DIAGNOSTIC ERROR SURFACE 🚨
                    </h2>
                    <p className="text-red-700">
                      Root cause error detected in AppShell children:
                    </p>
                    
                    {/* Error Message */}
                    <div className="text-left bg-red-100 p-4 rounded border">
                      <h3 className="font-bold text-red-800 mb-2">Error Message:</h3>
                      <pre className="text-sm text-red-900 whitespace-pre-wrap">
                        {error?.message || 'No error message available'}
                      </pre>
                    </div>

                    {/* Error Stack */}
                    <div className="text-left bg-red-100 p-4 rounded border">
                      <h3 className="font-bold text-red-800 mb-2">Stack Trace:</h3>
                      <pre className="text-xs text-red-900 whitespace-pre-wrap overflow-auto max-h-60">
                        {error?.stack || 'No stack trace available'}
                      </pre>
                    </div>

                    <button
                      onClick={resetError}
                      className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      Reset Error Boundary
                    </button>
                  </div>
                </div>
              </div>
            )}
          >
            {children}
          </ErrorBoundary>
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette
        open={isCommandPaletteOpen}
        onOpenChange={setIsCommandPaletteOpen}
      />
    </div>
  );
}