import AppBar from "../../../shared/components/AppBar";
import Card from "../../../shared/components/Card";
import Divider from "../../../shared/components/Divider";
import { RATINGS_PER_HOUR } from "../../../config/settings";

const timeOf = (date) => date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

// Shown instead of the form when this phone has already sent RATINGS_PER_HOUR ratings in the last hour.
// `until`: when it may rate again (null if the database refused it and the exact time isn't known).
export default function RateLimited({ until }) {
  return (
    <Card className="rate">
      <AppBar />
      <div className="script stagger" style={{ "--i": 1 }}>Thank you! ♡</div>
      <p className="sub2 stagger" style={{ "--i": 2 }}>
        YOU&apos;VE ALREADY RATED US {RATINGS_PER_HOUR} TIMES IN THE LAST HOUR.
        <br />
        {until ? `YOU CAN RATE AGAIN AT ${timeOf(until)}.` : "PLEASE TRY AGAIN A LITTLE LATER."}
      </p>
      <Divider />
    </Card>
  );
}
