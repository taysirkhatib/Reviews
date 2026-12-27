import { useAlerts } from "../lib/data";
import { can } from "../lib/me";
import { amountDue, kindsOf, linkOf, perWhat } from "../lib/shops";
import { num, usd } from "../lib/text";
import { askDeleteBranch, askOpenBranch, openNewBranch, openRenameBranch, openTelegram } from "../popups/Branch";
import { openCodes, openKinds } from "../popups/Codes";
import { Button, Card, Dot, IconButton, Mark, Pair, starred, Who } from "../ui/Parts";
import Table from "../ui/Table";
import { managerCell, PartHead } from "./parts";

// A SHOP > BRANCHES: their QR codes, their managers, and who gets their low reviews in Telegram
export default function Branches({ shop }) {
  const telegram = useAlerts(shop).data?.branches;
  const { two } = kindsOf(shop);
  return (
    <>
      <PartHead shop={shop} section="branches">
        {can("full") && (
          <>
            <Button kind="line" icon="qr" onClick={() => openKinds(shop)}>
              {two ? "Two QR codes a branch" : "One QR code a branch"}
            </Button>
            <Button kind="line" icon="plus" onClick={() => openNewBranch(shop)}>
              Add a branch
            </Button>
          </>
        )}
      </PartHead>
      <Card className="flush">
        <Table
          className="thirds"
          columns={[["Branch"], ["Reviews", "n less"], ["Average", "n mid"], ["Manager's login", "far full"], ["Telegram alerts", "full"], ["Status", "state"], ["", "end"]]}
          rows={shop.branches.map((b) => ({
            key: b.id,
            cells: [
              <Who pic={<Dot icon="pin" />} first={b.name} second={linkOf(shop, b).slice(8).replace(/\/$/, "")} />,
              num(b.n),
              starred(b.avg),
              managerCell(shop, b),
              telegram ? telegramCell(shop, b, telegram[b.id]) : "",
              <Mark state={b.open ? "active" : "suspended"}>{b.open ? "Open" : "Closed"}</Mark>,
              <>
                <Button kind="line small" onClick={() => openCodes(shop, b)}>
                  {two ? "QR codes" : "QR code"}
                  <span className="sr"> of {b.name}</span>
                </Button>
                <IconButton icon="edit" need="full" label={`Rename ${b.name}`} onClick={() => openRenameBranch(shop, b)} />
                {!b.main && (
                  <>
                    <IconButton icon="power" need="full" label={`${b.open ? "Close" : "Reopen"} ${b.name}`} onClick={() => askOpenBranch(shop, b)} />
                    <IconButton icon="trash" need="full" label={`Delete ${b.name}`} onClick={() => askDeleteBranch(shop, b)} />
                  </>
                )}
              </>,
            ],
          }))}
        />
        <footer className="pager">
          <span>
            {usd(shop.price)} a {perWhat(shop)} for each open branch
          </span>
          <b>{usd(amountDue(shop))}</b>
        </footer>
      </Card>
    </>
  );
}

// who gets the low reviews of one branch: "User 987654321", "Chat -100…"; `its`: of superadmin_alerts()
export const telegramNames = (its) => [its?.user && `User ${its.user}`, its?.chat && `Chat ${its.chat}`].filter(Boolean);

function telegramCell(shop, branch, its) {
  const [first, second] = telegramNames(its);
  if (!first) {
    if (!can("full")) return "–";
    return (
      <Button kind="text small" onClick={() => openTelegram(shop, branch)}>
        Add IDs<span className="sr"> for {branch.name}</span>
      </Button>
    );
  }
  const names = <Pair first={first} second={its.user_why || its.chat_why ? <span className="bad">Doesn&apos;t arrive</span> : second} />;
  return can("full") ? (
    <button type="button" className="link" aria-label={`Telegram of ${branch.name}: ${first}`} onClick={() => openTelegram(shop, branch)}>
      {names}
    </button>
  ) : (
    names
  );
}
