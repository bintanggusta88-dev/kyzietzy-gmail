import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { Toaster } from "sonner";
import { RouteScrollManager } from "./components/common/RouteScrollManager";
import { AuthProvider } from "./components/generated/AuthProvider";
import { Spinner } from "./components/generated/ui";

export function Layout() {
  return (
    <AuthProvider>
      <RouteScrollManager />
      <Suspense
        fallback={
          <div className="kx-shell flex min-h-[100dvh] items-center justify-center">
            <Spinner />
          </div>
        }
      >
        <Outlet />
      </Suspense>
      <Toaster
        theme="dark"
        position="top-center"
        richColors
        closeButton
        toastOptions={{
          style: {
            background: "#111114",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "#ffffff",
          },
        }}
      />
    </AuthProvider>
  );
}
