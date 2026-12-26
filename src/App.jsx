import { lazy, Suspense } from "react";
import useHashRoute from "./core/useHashRoute";
import { customerPageOf, isOwnerArea } from "./core/routes";
import Splash from "./ui/Splash";
import RatePage from "./customer/RatePage";
import Unavailable from "./customer/components/Unavailable";
import { BRAND } from "./core/brand";
import { isConfigured } from "./core/env";
import { SHOP } from "./core/shop";

// The login, dashboard and settings load only at their addresses, so customers download just the rating page.
// The reviews page loads only when opened too.
const AdminArea = lazy(() => import("./admin/AdminArea"));
const ReviewsPage = lazy(() => import("./customer/ReviewsPage"));

// "/" = customer rating screen, "/#/reviews" = the reviews page (any other address shows the rating screen).
// "/#/login", "/#/dashboard…", "/#/settings" = the owner area (see AdminArea); the addresses are listed in
// src/core/routes.js.
// An address no shop has (core/shop.js) shows only "no page here"; a shop without a folder of its own that couldn't be
// looked up (no connection) has no name, colours or questions to show, so it offers to try again.
export default function App() {
  const hash = useHashRoute();
  if (SHOP.status === null) return <Unavailable reason="noShop" />;
  if (isConfigured && !BRAND.name) return <Unavailable reason="offline" />;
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
