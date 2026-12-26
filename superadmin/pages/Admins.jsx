import { change } from "../lib/ask";
import { IDLE_CHOICES, LEVELS } from "../lib/choices";
import { useAdmins, useLog, useSessions } from "../lib/data";
import { ago, when } from "../lib/days";
import { whoDid } from "../lib/log";
import { can, useMe } from "../lib/me";
import { useRoute } from "../lib/route";
import { askMe } from "../lib/session";
import { askAdminPassword, askRemoveAdmin, openAdmin, openAdminRoles } from "../popups/Admin";
import { Button, Card, Face, Head, IconButton, LinkButton, Mark, Pair, Tabs, Waiting, Who } from "../ui/Parts";
import Select from "../ui/Select";
import Table from "../ui/Table";
import { toast } from "../ui/Toast";
import WorkButton from "../ui/WorkButton";

// ADMINS of this site, and where they are signed in
export default function Admins() {
  const sessions = useRoute().tab === "sessions";
  return (
    <>
      <Head title="Admins">
        {!sessions && (
          <>
            <Button kind="text" onClick={openAdminRoles}>
              What each role can do
            </Button>
            <Button icon="plus" need="full" onClick={() => openAdmin()}>
              Add an admin
            </Button>
          </>
        )}
      </Head>
      <Tabs
        label="Admins"
        links={[
          ["#/admins", "Admins", !sessions],
          ["#/admins/sessions", "Sessions", sessions],
        ]}
      />
      {sessions ? <Sessions /> : <List />}
    </>
  );
}

function List() {
  const me = useMe();
  const { data, error } = useAdmins();
  return (
    <Card className="flush">
      {data ? (
        <Table
          columns={[["Admin"], ["Role"], ["2-step sign-in", "mid"], ["Last sign-in", "mid"], ["", "end"]]}
          rows={data.map((a) => ({
            key: a.id,
            cells: [
              <Who
                pic={<Face name={a.name} />}
                first={
                  <>
                    {a.name} {a.id === me.id && <span className="soft">(you)</span>}
                  </>
                }
                second={a.email}
              />,
              <Pair first={LEVELS[a.level][0]} second={LEVELS[a.level][1]} />,
              a.step ? <Mark state="active">On</Mark> : <Mark state="soon">Not set up</Mark>,
              a.seen ? when(a.seen) : "Never",
              a.id === me.id ? (
                <LinkButton kind="line small" href="#/account">
                  Your account
                </LinkButton>
              ) : (
                <>
                  <IconButton icon="key" need="full" label={`New password for ${a.name}`} onClick={() => askAdminPassword(a)} />
                  <IconButton icon="edit" need="full" label={`Change ${a.name}`} onClick={() => openAdmin(a)} />
                  <IconButton icon="trash" need="full" label={`Remove ${a.name}`} onClick={() => askRemoveAdmin(a)} />
                </>
              ),
            ],
          }))}
        />
      ) : (
        <div className="pad">
          <Waiting error={error} count={5} />
        </div>
      )}
    </Card>
  );
}

function Sessions() {
  const me = useMe();
  const admins = useAdmins().data || [];
  const { data, error } = useSessions();
  const signins = useLog({ type: "signin" }, null, null, 8);
  const nameOf = (id) => admins.find((a) => a.id === id)?.name || "";
  async function setIdle(minutes) {
    const wrong = (await change("superadmin_set_idle", { minutes: Number(minutes) })).error;
    if (!wrong) await askMe();
    toast(wrong || "Saved");
  }
  return (
    <>
      <Card
        className="flush"
        title="Signed in now"
        acts={
          <>
            <span className="soft">Sign out when nothing is done</span>
            <Select label="Sign out when nothing is done" value={me.idle} onChange={setIdle} disabled={!can("full")} options={Object.entries(IDLE_CHOICES).map(([minutes, name]) => [minutes, `After ${name}`])} />
          </>
        }
      >
        {data ? (
          <Table
            className="beside"
            columns={[["Admin"], ["Device"], ["Last used"], ["", "end"]]}
            rows={data.map((s) => ({
              key: s.id,
              cells: [
                <b>{nameOf(s.who)}</b>,
                <Pair first={s.device || "Unknown"} second={s.ip} />,
                ago(s.used),
                s.here ? (
                  <span className="soft">This device</span>
                ) : (
                  <WorkButton kind="line small" need={s.who === me.id ? "" : "full"} work={async () => (await change("superadmin_end_session", { session: s.id })).error} done="Signed out">
                    Sign out
                  </WorkButton>
                ),
              ],
            }))}
          />
        ) : (
          <div className="pad">
            <Waiting error={error} count={4} />
          </div>
        )}
      </Card>
      <Card className="flush" title="Latest sign-ins">
        {signins.data ? (
          <Table empty="Nobody signed in yet." columns={[["When"], ["Who"], ["From"]]} rows={signins.data.map((e) => ({ key: e.id, cells: [when(e.at), whoDid(e), <span className="soft">{e.from}</span>] }))} />
        ) : (
          <div className="pad">
            <Waiting error={signins.error} count={4} />
          </div>
        )}
      </Card>
    </>
  );
}
