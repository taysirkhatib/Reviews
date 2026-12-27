import { useDays, usePayments, useShop } from "../lib/data";
import { DAY_MONTH, dayOf, show, today } from "../lib/days";
import { can } from "../lib/me";
import { setPick } from "../lib/picks";
import { shopHref } from "../lib/route";
import { averageOf, branchCount, countryName, daysOf, lateText, managersOf, openBranches, owed, ownerLogin, ownersOf, rating, seenText, stateOf, typeName, weeksOf } from "../lib/shops";
import { num, percent, plural, sum, usd } from "../lib/text";
import { NO_FILTER } from "../pages/Customers";
import { openRatingPage } from "../popups/Codes";
import { say } from "../popups/Message";
import { openPay } from "../popups/Pay";
import Chart from "../ui/Chart";
import { Figures, VisLine, VisRing } from "../ui/Figures";
import Icon from "../ui/Icon";
import { Button, Card, Empty, Face, Facts, Mark, Meter, Pair, starred, Waiting, Who } from "../ui/Parts";
import { PartHead, TurnOn, VisStars } from "./parts";

// A SHOP > OVERVIEW: what has to be done now, how it does, its branches and its owner
export default function Overview({ shop }) {
  const state = stateOf(shop);
  return (
    <>
      <PartHead shop={shop} section="overview">
        <Button kind="line" icon="open" onClick={() => openRatingPage(shop)}>
          Rating page
        </Button>
        <Button kind="line" icon="whatsapp" need="full" onClick={() => say("checkin", "Message", shop)}>
          Message the owner
        </Button>
        {!["late", "suspended"].includes(state) && (
          <Button need="money" onClick={() => openPay(shop)}>
            Record payment
          </Button>
        )}
      </PartHead>
      {state === "late" && (
        <Now late icon="wallet" first={`${usd(owed(shop))}, ${lateText(shop).toLowerCase()}`} second={[branchCount(openBranches(shop)), shop.until && `paid until ${show(shop.until, DAY_MONTH)}`].filter(Boolean).join(", ")}>
          <Button kind="line" need="money" onClick={() => say("reminder", "Payment reminder", shop)}>
            Remind
          </Button>
          <Button need="money" onClick={() => openPay(shop)}>
            Record payment
          </Button>
        </Now>
      )}
      {state === "suspended" && (
        <Now icon="power" first="Suspended" second="Its rating page and logins are off, and its data is kept.">
          <TurnOn shop={shop} />
        </Now>
      )}
      <Numbers shop={shop} />
      <div className="main-side">
        <LastDays shop={shop} />
        <div className="col">
          <Branches shop={shop} />
          <Owner shop={shop} />
        </div>
      </div>
    </>
  );
}

const Now = ({ late, icon, first, second, children }) => (
  <section className={late ? "card now late" : "card now"}>
    <i>
      <Icon name={icon} size={20} />
    </i>
    <div>
      <Pair first={first} second={second} />
    </div>
    <div className="acts">{children}</div>
  </section>
);

const More = ({ shop, section, need, children }) =>
  can(need) && (
    <a className="more" href={shopHref(shop, section)}>
      {children}
    </a>
  );

function Numbers({ shop }) {
  const guests = useShop(shop).data?.customers;
  return (
    <Figures
      id={shop.id}
      cells={[
        { name: "Reviews", value: num(shop.n), note: `${num(shop.n30)} in the last 30 days`, href: shopHref(shop, "summary"), icon: "chat", vis: shop.n > 0 && <VisLine values={weeksOf([shop])} /> },
        { name: "Average", value: rating(shop.avg), note: shop.n30 ? `${rating(shop.avg30)} in the last 30 days` : "None in the last 30 days", href: shopHref(shop, "summary"), icon: "star", vis: <VisStars value={shop.avg} /> },
        {
          name: "Customers",
          value: guests ? num(guests.n) : "–",
          note: guests?.n ? `${percent(guests.back, guests.n)}% came back` : guests && "Nobody yet",
          ...(can("see") && {
            href: "#/customers",
            onClick: () => {
              setPick("customers/filters", { ...NO_FILTER, shop: shop.id });
              setPick("customers/page", 0);
            },
          }),
          icon: "users",
          vis: guests?.n > 0 && <VisRing part={guests.back / guests.n} />,
        },
      ]}
    />
  );
}

function LastDays({ shop }) {
  const { data, error } = useDays(shop);
  const rows = data && daysOf(data.rows, "all", 30);
  return (
    <Card
      title="Last 30 days"
      acts={
        <More shop={shop} section="summary">
          All its numbers
        </More>
      }
    >
      {!shop.n ? (
        <Empty>Reviews show here as soon as guests scan the QR codes.</Empty>
      ) : rows ? (
        <Chart
          points={rows.map((r) => ({
            key: r.day,
            name: show(r.day, { weekday: "short", ...DAY_MONTH }),
            axis: show(r.day, DAY_MONTH),
            v: r.n,
            tone: r.day === today() ? "part" : "",
            more: r.n ? `average ${rating(averageOf(r))}` : "",
          }))}
          label="Reviews by day"
          second="Reviews"
          read={(p) => plural(p.v, "review")}
          mean={sum(rows, (r) => r.n) / rows.length}
          height={260}
        />
      ) : (
        <Waiting error={error} count={8} />
      )}
    </Card>
  );
}

const FIRST = 5;
function Branches({ shop }) {
  const list = shop.branches.slice(0, FIRST);
  const most = Math.max(1, ...list.map((b) => b.n30));
  return (
    <Card
      title="Branches"
      acts={
        <More shop={shop} section="branches" need="see">
          {shop.branches.length > FIRST ? `All ${shop.branches.length}` : "Manage"}
        </More>
      }
    >
      <ul className="shares">
        {list.map((b) => (
          <li key={b.id}>
            <span>
              <Pair first={b.name} second={managersOf(shop, b.id)[0]?.email} />
            </span>
            {b.open ? starred(b.avg) : <Mark state="suspended">Closed</Mark>}
            <Meter part={b.n30 / most} />
            <small>{plural(b.n30, "review")} in the last 30 days</small>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Owner({ shop }) {
  const payments = usePayments().data?.filter((p) => p.shop === shop.id);
  const seen = ownersOf(shop).map((l) => l.seen).filter(Boolean).sort().at(-1);
  return (
    <Card
      title="Owner"
      acts={
        <More shop={shop} section="details" need="see">
          Edit
        </More>
      }
    >
      <Who pic={<Face name={shop.owner} />} first={shop.owner} second={ownerLogin(shop) || "No login yet"} />
      <Facts
        rows={[
          ["Last sign-in", seenText(seen)],
          ["Business", `${typeName(shop)}, ${countryName(shop.country)}`],
          ["With Rately since", show(dayOf(shop.since), { month: "long", year: "numeric" })],
          ["Paid so far", payments && usd(sum(payments, (p) => p.amount))],
          ["Paid until", shop.until && show(shop.until)],
          shop.notes && ["Notes", shop.notes],
        ]}
      />
    </Card>
  );
}
