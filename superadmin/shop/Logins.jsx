import { usernameOf } from "../../src/core/usernames";
import { branchName, seenText } from "../lib/shops";
import { askLoginPassword, askRemoveLogin, openLogin, openShopRoles } from "../popups/Login";
import { Button, Card, Face, IconButton, Mail, Who } from "../ui/Parts";
import Table from "../ui/Table";
import { PartHead } from "./parts";

// A SHOP > LOGINS: its owners and the managers of its branches
export default function Logins({ shop }) {
  const place = (l) => (l.role === "owner" ? -1 : shop.branches.findIndex((b) => b.id === l.branch));
  const list = shop.logins.map((l) => ({ ...l, username: usernameOf(l.email) })).sort((a, b) => place(a) - place(b) || a.username.localeCompare(b.username));
  return (
    <>
      <PartHead shop={shop} section="logins">
        <Button kind="text" onClick={() => openShopRoles(shop)}>
          What each role can do
        </Button>
        <Button kind="line" icon="plus" need="full" onClick={() => openLogin(shop)}>
          New login
        </Button>
      </PartHead>
      <Card className="flush">
        <Table
          className="thirds"
          empty="No logins yet."
          columns={[["Login"], ["Role"], ["Sees"], ["Last sign-in", "mid"], ["", "end"]]}
          rows={list.map((l) => ({
            key: l.id,
            cells: [
              <Who pic={<Face name={l.username} />} first={<Mail>{l.username}</Mail>} />,
              l.role === "owner" ? "Owner" : "Branch manager",
              l.role === "owner" ? "Every branch" : branchName(shop, l.branch),
              seenText(l.seen),
              <>
                <IconButton icon="key" need="full" label={`New password for ${l.username}`} onClick={() => askLoginPassword(shop, l)} />
                <IconButton icon="edit" need="full" label={`Change ${l.username}`} onClick={() => openLogin(shop, l)} />
                <IconButton icon="trash" need="full" label={`Remove ${l.username}`} onClick={() => askRemoveLogin(shop, l)} />
              </>,
            ],
          }))}
        />
      </Card>
    </>
  );
}
