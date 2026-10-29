import useHashRoute from "./hooks/useHashRoute";
import RatePage from "./pages/RatePage";
import DashboardPage from "./pages/DashboardPage";

// "/" = customer rating screen, "/#/admin" = owner login + dashboard.
export default function App() {
  const hash = useHashRoute();
  return hash === "#/admin" ? <DashboardPage /> : <RatePage />;
}
