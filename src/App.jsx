import useHashRoute from "./shared/hooks/useHashRoute";
import RatePage from "./pages/rate/RatePage";
import DashboardPage from "./pages/dashboard/DashboardPage";

// "/" = customer rating screen, "/#/admin" = owner login + dashboard.
export default function App() {
  const hash = useHashRoute();
  return hash === "#/admin" ? <DashboardPage /> : <RatePage />;
}
