import { lazy, Suspense } from "react";
import useHashRoute from "./core/useHashRoute";
import { customerPageOf, isOwnerArea } from "./core/routes";
import Splash from "./ui/Splash";
import RatePage from "./customer/RatePage";

// The login, dashboard and settings load only at their addresses, so customers download just the rating page.
// The reviews and feedback pages load only when opened too.
const AdminArea = lazy(() => import("./admin/AdminArea"));
const ReviewsPage = lazy(() => import("./customer/ReviewsPage"));
const FeedbackPage = lazy(() => import("./customer/FeedbackPage"));

// "/" = customer rating screen, "/#/reviews" = the reviews page, "/#/feedback" = suggestions & complaints.
// "/#/login", "/#/dashboard…", "/#/settings" = the owner area (see AdminArea); the addresses are listed in
// src/core/routes.js.
export default function App() {
  const hash = useHashRoute();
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
      {page === "reviews" ? <ReviewsPage /> : <FeedbackPage />}
    </Suspense>
  );
}
