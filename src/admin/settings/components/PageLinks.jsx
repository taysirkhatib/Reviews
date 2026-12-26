import { useState } from "react";
import Icon from "../../../ui/Icon";
import { BRAND } from "../../../core/brand";
import CopyButton from "../../shell/CopyButton";
import QrCode from "../../shell/QrCode";
import { downloadQrCard } from "../../shell/qr";
import { pageLink, shortLink } from "../../shell/links";

// A customer page's links (route: "#/reviews"): the main one, and with several branches one
// per branch (?branch=<code>), each with its QR code, OPEN, COPY and DOWNLOAD QR (a print-ready card).
// caption: the line under the printed QR code ("SCAN TO SEE OUR REVIEWS"); name: the file name's middle part.
export default function PageLinks({ route, branches = [], mainHint, caption, name }) {
  const [busy, setBusy] = useState(null);
  const many = branches.length > 1;
  const links = [
    { key: "main", label: many ? "Main link" : "Page link", link: pageLink(route), hint: mainHint, branchName: "" },
    ...(many
      ? branches.map((branch) => ({
          key: branch.id,
          label: branch.name,
          link: pageLink(route, branch.code),
          hint: branch.active ? "" : "Closed branch",
          branchName: branch.name,
          code: branch.code,
        }))
      : []),
  ];

  async function download({ key, link, branchName, code }) {
    setBusy(key);
    await downloadQrCard({ link, branchName, caption, fileName: `${BRAND.id}-${name}${code ? `-${code}` : ""}-qr.png` });
    setBusy(null);
  }

  return (
    <section className="panel set-card page-links" aria-label="Links">
      <span className="set-label">{many ? "Links" : "Link"}</span>
      <ul>
        {links.map((item) => (
          <li key={item.key}>
            <span className="qr-box page-link-qr">
              <QrCode text={item.link} label={`QR code: ${item.label}`} />
            </span>
            <div className="page-link-name">
              <b>{item.label}</b>
              {item.hint && <small>{item.hint}</small>}
            </div>
            <a className="link-chip" href={item.link} target="_blank" rel="noopener noreferrer" title="Open the page">
              <Icon name="link" size={15} />
              <span>{shortLink(item.link)}</span>
              <Icon name="external" size={13} />
            </a>
            <CopyButton text={item.link} label="COPY" />
            <button type="button" className="tbtn with-icon" disabled={busy === item.key} onClick={() => download(item)}>
              {busy === item.key ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={15} />}
              {busy === item.key ? "PREPARING…" : "QR"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
