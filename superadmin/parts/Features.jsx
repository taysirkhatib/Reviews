import { useEffect, useState } from "react";
import { fetchAiReportsSettings, saveAiReportsSettings } from "../../src/core/siteSettings";
import { telegram } from "../lib/shops";

// A SHOP'S FEATURES: AI reports (weekly and monthly, on your OpenAI key) and Telegram alerts about low ratings, sent
// by the Rately bot to the shop's group once the group is linked with a code.
export default function Features({ shop }) {
  const [ai, setAi] = useState(null);
  const [tg, setTg] = useState(null); // admin_telegram's answer (003)
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchAiReportsSettings().then(({ data, error }) => (error ? setMessage(error.message) : setAi(Boolean(data?.enabled))));
    telegram().then(({ data, error }) => (error ? setMessage(error.message) : setTg(data)));
  }, [shop.id]);

  async function change(action, apply) {
    setBusy(true);
    const { data, error } = await action();
    setBusy(false);
    setMessage(error?.message || "");
    if (!error) apply(data);
  }

  const toggleAi = () => change(() => saveAiReportsSettings(!ai), () => setAi(!ai));
  const setTelegram = (changes) => change(() => telegram(changes), setTg);

  return (
    <section className="card" aria-labelledby="ft-h">
      <h2 id="ft-h">Features</h2>
      <label className="switch">
        <input type="checkbox" checked={Boolean(ai)} disabled={ai === null || busy} onChange={toggleAi} />
        <span>
          <b>AI reports</b>
          <small>Weekly on Mondays and monthly on the 1st, at 9:00 the shop&apos;s time. On your OpenAI key.</small>
        </span>
      </label>

      {tg && (
        <div className="telegram">
          {!tg.bot ? (
            <p className="muted">
              Telegram alerts: the Rately bot isn&apos;t set up yet (telegram_set_bot in the SQL Editor, see
              supabase/migrations/003_telegram_shops.sql).
            </p>
          ) : (
            <>
              <label className="switch">
                <input type="checkbox" checked={tg.enabled} disabled={busy || !tg.linked} onChange={() => setTelegram({ turn_on: !tg.enabled })} />
                <span>
                  <b>Telegram alerts</b>
                  <small>{tg.linked ? `Linked to “${tg.chat || "a group"}” via @${tg.bot}` : "No group linked yet."}</small>
                </span>
              </label>
              {tg.linked && (
                <label className="field inline">
                  Alert for ratings of
                  <select value={tg.max_stars} disabled={busy} onChange={(e) => setTelegram({ stars: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n} ★ or less
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {tg.code ? (
                <p className="note gold">
                  In the shop&apos;s Telegram group, add @{tg.bot} and send <code>/link {tg.code}</code> (works for 24 hours).
                </p>
              ) : (
                <button type="button" className="btn small ghost" disabled={busy} onClick={() => setTelegram({ new_code: true })}>
                  {tg.linked ? "Link another group" : "Make a link code"}
                </button>
              )}
            </>
          )}
        </div>
      )}
      <p className="msg error" role="status">
        {message}
      </p>
    </section>
  );
}
