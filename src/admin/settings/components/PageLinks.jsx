import Icon from "../../../ui/Icon";
import CopyButton from "./CopyButton";
import { pageLink, shortLink } from "../lib/helpers";

// A customer page's links (route: "#/reviews" or "#/feedback"): the main one, and with several branches one
// per branch (?branch=<code>), each with OPEN and COPY.
export default function PageLinks({ route, branches = [], mainHint }) {
  const many = branches.length > 1;
  const links = [
    { key: "main", label: many ? "Main link" : "Page link", link: pageLink(route), hint: mainHint },
    ...(many
      ? branches.map((branch) => ({
          key: branch.id,
          label: branch.name,
          link: pageLink(route, branch.code),
          hint: branch.active ? "" : "Closed branch",
        }))
      : []),
  ];
  return (
    <section className="panel set-card page-links" aria-label="Links">
      <span className="set-label">{many ? "Links" : "Link"}</span>
      <ul>
        {links.map(({ key, label, link, hint }) => (
          <li key={key}>
            <div className="page-link-name">
              <b>{label}</b>
              {hint && <small>{hint}</small>}
            </div>
            <a className="link-chip" href={link} target="_blank" rel="noopener noreferrer" title="Open the page">
              <Icon name="link" size={15} />
              <span>{shortLink(link)}</span>
              <Icon name="external" size={13} />
            </a>
            <CopyButton text={link} label="COPY" />
          </li>
        ))}
      </ul>
    </section>
  );
}
