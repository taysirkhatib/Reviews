import { lazy, Suspense } from "react";
import useHashRoute from "./shared/hooks/useHashRoute";
import Splash from "./shared/components/Splash";
import RatePage from "./pages/rate/RatePage";

// The owner's login + dashboard load only at "/#/admin", so customers download just the rating page.
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage"));

// "/" = customer rating screen, "/#/admin" = owner login + dashboard.
export default function App() {
  const hash = useHashRoute();
  if (hash !== "#/admin") return <RatePage />;
  return (
    <Suspense fallback={<Splash />}>
      <DashboardPage />
    </Suspense>
  );
}
