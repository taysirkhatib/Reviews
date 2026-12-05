import { lazy, Suspense } from "react";
import useHashRoute from "./core/useHashRoute";
import Splash from "./ui/Splash";
import RatePage from "./customer/RatePage";

// The login, dashboard and settings load only at "/#/admin…", so customers download just the rating page.
const AdminArea = lazy(() => import("./admin/AdminArea"));

// "/" = customer rating screen. "/#/admin" = login, then the dashboard or settings by account role
// (see AdminArea). "/#/admin/dashboard" = the dashboard for admins.
export default function App() {
  const hash = useHashRoute();
  const ownerArea = hash === "#/admin" || hash.startsWith("#/admin/");
  if (!ownerArea) return <RatePage />;
  return (
    <Suspense fallback={<Splash />}>
      <AdminArea hash={hash} />
    </Suspense>
  );
}
