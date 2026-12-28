import { useEffect, useState } from "react";
import { change, refresh } from "../lib/ask";
import { useAlerts, useShop } from "../lib/data";
import { cityOf, dayName, dayOf } from "../lib/days";
import { ERRORS } from "../lib/errors";
import { can } from "../lib/me";
import { shopHref } from "../lib/route";
import { managersOf, openBranches } from "../lib/shops";
import { sendTest } from "../lib/telegram";
import { cost, ended, plural } from "../lib/text";
import { turnAi } from "../pages/AiUse";
import { openTelegram, TestAnswers } from "../popups/Branch";
import { Group, Seg } from "../ui/Form";
import LiveSwitch from "../ui/LiveSwitch";
import { Button, Card, Facts, IconButton, Pair, Waiting } from "../ui/Parts";
import { useWork } from "../ui/Popup";
import { copy } from "../ui/Qr";
import { toast } from "../ui/Toast";
import WorkButton from "../ui/WorkButton";
import { telegramNames } from "./Branches";
import { PartHead } from "./parts";

// A SHOP > ALERTS AND AI: the low reviews that go to Telegram, who gets them, the AI reports, and whether the shop may write to its customers
export default function Alerts({ shop }) {
  const { data, error } = useAlerts(shop);
  return (
    <>
      <PartHead shop={shop} section="alerts" />
      <div className="halves">
        <Card title="Telegram alerts">{data ? <Telegram shop={shop} alerts={data} /> : <Waiting error={error} count={7} />}</Card>
        <div className="col">
          <Ai shop={shop} />
          <Messages shop={shop} />
        </div>
      </div>
      {data && <ByBranch shop={shop} alerts={data} />}
    </>
  );
}

const STARS = [
  [1, "1 ★"],
  [2, "2 ★ or less"],
  [3, "3 ★ or less"],
];
function Telegram({ shop, alerts: { bot, on, stars, group, why, trouble, last, code, branches } }) {
  const { busy, problem, run } = useWork();
  const [answers, setAnswers] = useState([]);
  const full = can("full");
  const own = Object.values(branches).length; // branches with IDs of their own
  const anybody = group || own > 0;
  const to = [group && `the group “${group}”`, own > 0 && `${plural(own, "branch", "branches")} on their own`].filter(Boolean).join(", and ");
  const set = async (args) => (await change("superadmin_alerts", { shop: shop.id, ...args })).error;
  // the group's answer to the link code shows without waiting for the next minute
  useEffect(() => {
    if (!code) return undefined;
    const timer = setInterval(refresh, 6000);
    return () => clearInterval(timer);
  }, [code]);

  return (
    <>
      <LiveSwitch
        on={on}
        disabled={!full || !anybody}
        title="Send an alert for low reviews"
        text={anybody ? `To ${to}` : "No group linked yet"}
        save={async (next) => {
          const wrong = await set({ turn_on: next });
          if (!wrong) toast(`Telegram alerts are ${next ? "on" : "off"}`);
          return wrong;
        }}
      />
      <fieldset className="col" disabled={!full}>
        <Group label="Alert from">
          <Seg
            label="Alert from"
            value={stars}
            options={STARS}
            onChange={async (n) => {
              if (n !== stars) toast((await set({ stars: n })) || "Saved");
            }}
          />
        </Group>
      </fieldset>
      {on && <Facts rows={[["Last alert", trouble ? <span className="bad">{dayName(dayOf(trouble))}, refused</span> : last ? dayName(dayOf(last.at)) : "None yet"]]} />}
      {why && (
        <p className="note red">
          {ended(why)} {bot && `Add @${bot} to it again, then send a test alert.`}
        </p>
      )}
      {code && (
        <div className="note">
          <p>
            In the shop&apos;s Telegram group, add <b>@{bot}</b> and send:
          </p>
          <p className="code">
            <code>/link {code}</code>
            <IconButton icon="copy" label="Copy the link code" onClick={() => copy(`/link ${code}`)} />
          </p>
          <small>Works once, for 24 hours.</small>
        </div>
      )}
      {!bot && <p className="note">The Telegram bot isn&apos;t set up yet, so nothing is sent.</p>}
      {full && bot && (
        <p className="acts">
          {anybody && (
            <Button kind="line" icon="send" disabled={busy} onClick={() => run(() => sendTest(shop.id, null, setAnswers))}>
              Send a test alert
            </Button>
          )}
          {!code && (
            <WorkButton kind="line" work={() => set({ new_code: true })}>
              {group ? "Link another group" : "Link a group"}
            </WorkButton>
          )}
        </p>
      )}
      {problem && (
        <p className="bad" role="alert">
          {problem}
        </p>
      )}
      <TestAnswers list={answers} />
    </>
  );
}

// a branch can have a person, a group or both of its own: they get its low reviews, and only its
const ByBranch = ({ shop, alerts: { group, branches } }) => (
  <Card className="flush" title="Alerts of one branch">
    <ul className="lines">
      {shop.branches.map((b) => {
        const its = branches[b.id];
        const names = telegramNames(its).join(", ");
        const wrong = its?.user_why || its?.chat_why;
        return (
          <li key={b.id}>
            <div>
              <Pair
                first={b.name}
                second={
                  names ? (
                    <>
                      {names}
                      {wrong && <span className="bad">. {ended(wrong)}</span>}
                    </>
                  ) : group ? (
                    "Only the group"
                  ) : (
                    "Nobody yet"
                  )
                }
              />
            </div>
            <Button kind="line small" need="full" onClick={() => openTelegram(shop, b)}>
              {names ? "Change" : "Add IDs"}
              <span className="sr"> of {b.name}</span>
            </Button>
          </li>
        );
      })}
    </ul>
  </Card>
);

// SEND MESSAGE on the shop's Customers tab (`messages` is missing while the database is older than this switch: then it is on)
async function turnMessages(shop, on) {
  if (shop.messages === undefined) return ERRORS.database;
  const { error } = await change("superadmin_save", { shop: shop.id, part: "customers", changes: { customers: { send: on } } });
  if (!error) toast(`Messages to customers are ${on ? "on" : "off"} for ${shop.name}`);
  return error;
}
const Messages = ({ shop }) => (
  <Card title="Messages to customers">
    <LiveSwitch
      on={shop.messages !== false}
      disabled={!can("full")}
      title="Let this shop send messages"
      text="SEND MESSAGE on its Customers page, by WhatsApp"
      save={(on) => turnMessages(shop, on)}
    />
  </Card>
);

function Ai({ shop }) {
  const ai = useShop(shop).data?.ai;
  const many = openBranches(shop) > 1;
  // with one branch its owner reads them
  const unread = shop.ai.on && many ? shop.branches.filter((b) => b.open && !managersOf(shop, b.id).length) : [];
  return (
    <Card title="AI reports">
      <LiveSwitch on={shop.ai.on} disabled={!can("full")} title="Write reports for this shop" text="On your OpenAI key" save={(on) => turnAi(shop, on)} />
      <Facts
        rows={[
          ["Every Monday", "Last week, for each branch"],
          ["On the 1st", `Last month${many ? ", for each branch and the whole shop" : ""}`],
          ["Time", `9:00 in ${cityOf(shop.zone)}`],
          ["This month", ai && `${plural(ai.month, "report")}${ai.month ? `, ${cost(ai.cost)}` : ""}`],
        ]}
      />
      {unread.length > 0 && (
        <p className="note">
          Nobody at the shop can read the reports of {unread.map((b) => b.name).join(", ")}: no manager&apos;s login yet.{" "}
          <a className="more" href={shopHref(shop, "logins")}>
            Logins
          </a>
        </p>
      )}
    </Card>
  );
}
