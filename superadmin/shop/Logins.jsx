import { usernameOf } from "../../src/core/usernames";
import { branchName, pageNames, roleName, seenText } from "../lib/shops";
import { askRemoveLogin, openLogin, openLoginPassword, openShopRoles, showPassword } from "../popups/Login";
import { Button, Card, Face, IconButton, Mail, Pair, Who } from "../ui/Parts";
import Table from "../ui/Table";
import { WorkIcon } from "../ui/WorkButton";
import { PartHead } from "./parts";

// A SHOP > LOGINS: its owners, the managers of its branches, and the custom ones
export default function Logins({ shop }) {
  const place = (l) => (l.role === "owner" ? -2 : l.branch ? shop.branches.findIndex((b) => b.id === l.branch) : -1);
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
              roleName(l),
              <Pair key="sees" first={l.branch ? branchName(shop, l.branch) : "Every branch"} second={l.role === "custom" && pageNames(l).join(", ")} />,
              seenText(l.seen),
              <>
                <WorkIcon icon="eye" need="full" label={`Show the password of ${l.username}`} work={() => showPassword(shop, l)} />
                <IconButton icon="key" need="full" label={`New password for ${l.username}`} onClick={() => openLoginPassword(shop, l)} />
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
