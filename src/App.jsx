import { lazy, Suspense } from "react";
import useHashRoute from "./core/useHashRoute";
import { isOwnerArea } from "./core/routes";
import Splash from "./ui/Splash";
import RatePage from "./customer/RatePage";

// The login, dashboard and settings load only at their addresses, so customers download just the rating page.
const AdminArea = lazy(() => import("./admin/AdminArea"));

// "/" = customer rating screen. "/#/login", "/#/dashboard…", "/#/settings" = the owner area (see AdminArea);
// the addresses are listed in src/core/routes.js.
export default function App() {
  const hash = useHashRoute();
  if (!isOwnerArea(hash)) return <RatePage />;
  return (
    <Suspense fallback={<Splash />}>
      <AdminArea hash={hash} />
    </Suspense>
  );
}
