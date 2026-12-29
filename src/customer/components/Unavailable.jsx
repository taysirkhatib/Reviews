import AppBar from "../../ui/AppBar";
import RateCard from "./RateCard";
import Divider from "../../ui/Divider";

// Shown instead of the form when this page can't take a rating:
//   closed   the QR code's branch is closed (name: the branch)    unknown  the QR code's branch doesn't exist
//   setup    the shop isn't open yet                              paused   the shop is paused
//   noShop   no shop has this address                             offline  the shop couldn't be looked up
// (the last two have no company header to show)
const LINES = {
  closed: ["THIS BRANCH ISN'T TAKING RATINGS ANY MORE.", "PLEASE ASK OUR STAFF FOR THE CURRENT ONE."],
  unknown: ["THIS QR CODE ISN'T VALID.", "PLEASE ASK OUR STAFF FOR THE CURRENT ONE."],
  setup: ["THIS PAGE ISN'T OPEN YET.", "PLEASE COME BACK SOON."],
  paused: ["THIS PAGE IS PAUSED FOR NOW.", "PLEASE COME BACK LATER."],
  noShop: ["THERE'S NO PAGE AT THIS ADDRESS.", "PLEASE CHECK THE LINK OR THE QR CODE."],
  offline: ["THIS PAGE COULDN'T LOAD.", "PLEASE CHECK YOUR INTERNET CONNECTION."],
};

export default function Unavailable({ reason, name }) {
  const [first, second] = LINES[reason];
  const nameless = ["noShop", "offline"].includes(reason);
  return (
    <RateCard plain={nameless}>
      {!nameless && <AppBar branch={reason === "closed" && name ? name : undefined} />}
      <div className="script stagger" style={{ "--i": 1 }}>Sorry!</div>
      <p className="sub2 stagger" style={{ "--i": 2 }}>
        {first}
        <br />
        {second}
      </p>
      {reason === "offline" && (
        <button className="btn" onClick={() => window.location.reload()}>
          TRY AGAIN
        </button>
      )}
      <Divider />
    </RateCard>
  );
}
