import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import Divider from "../../ui/Divider";

// Shown instead of the form when the QR code's branch is closed (closed = true) or doesn't exist.
export default function BranchUnavailable({ closed, name }) {
  return (
    <Card className="rate">
      <AppBar branch={closed && name ? name : undefined} />
      <div className="script stagger" style={{ "--i": 1 }}>Sorry!</div>
      <p className="sub2 stagger" style={{ "--i": 2 }}>
        {closed ? "THIS BRANCH ISN'T TAKING RATINGS ANY MORE." : "THIS QR CODE ISN'T VALID."}
        <br />
        PLEASE ASK OUR STAFF FOR THE CURRENT ONE.
      </p>
      <Divider />
    </Card>
  );
}
