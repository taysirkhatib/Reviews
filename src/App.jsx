import { lazy, Suspense } from "react";
import useHashRoute from "./core/useHashRoute";
import { customerPageOf, isOwnerArea } from "./core/routes";
import Splash from "./ui/Splash";
import RatePage from "./customer/RatePage";
import Unavailable from "./customer/components/Unavailable";
import { SHOP } from "./core/shop";

// The login, dashboard and settings load only at their addresses, so customers download just the rating page.
// The reviews page loads only when opened too.
const AdminArea = lazy(() => import("./admin/AdminArea"));
const ReviewsPage = lazy(() => import("./customer/ReviewsPage"));

// "/" = customer rating screen, "/#/reviews" = the reviews page (any other address shows the rating screen).
// "/#/login", "/#/dashboard…", "/#/settings" = the owner area (see AdminArea); the addresses are listed in
// src/core/routes.js.
// An address no shop has (core/shop.js) shows only "no page here".
export default function App() {
  const hash = useHashRoute();
  if (SHOP.status === null) return <Unavailable reason="noShop" />;
  if (isOwnerArea(hash)) {
    return (
      <Suspense fallback={<Splash />}>
        <AdminArea hash={hash} />
      </Suspense>
    );
  }
  const page = customerPageOf(hash);
  if (page === "rate") return <RatePage />;
  return (
    <Suspense fallback={<Splash />}>
      <ReviewsPage />
    </Suspense>
  );
}
