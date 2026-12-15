import { FEEDBACK_PAGE } from "../../../core/routes";
import { FEEDBACK_PAGE_DEFAULTS, TEXT_MAX } from "../../../core/pages";
import { TextField } from "../components/Fields";
import PageLinks from "../components/PageLinks";
import SaveBar from "../components/SaveBar";
import SectionHead from "../components/SectionHead";
import Switch from "../components/Switch";
import { DatabaseSetup } from "../components/SetupNotices";

// The page's words an admin can change, in the order shown: [key, label, max length, hint].
const FIELDS = [
  ["First screen", [
    ["heading", "Heading", TEXT_MAX],
    ["intro", "Line under it", TEXT_MAX],
  ]],
  ["The two choices", [
    ["suggestionLabel", "Suggestion: name", 24],
    ["suggestionText", "Suggestion: line under it", TEXT_MAX],
    ["complaintLabel", "Complaint: name", 24],
    ["complaintText", "Complaint: line under it", TEXT_MAX],
  ]],
  ["After sending", [
    ["suggestionThanks", "Thank-you for a suggestion", 140],
    ["complaintThanks", "Thank-you for a complaint", 140],
  ]],
];

// SETTINGS > FEEDBACK PAGE: the suggestions & complaints page (/#/feedback): its links, on / off and its words.
// Messages sent there show in the dashboard's FEEDBACK tab.
export default function FeedbackPageSection({ page, branches, notify }) {
  const { loading, error, missing, draft, setDraft } = page;
  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">Couldn&apos;t load the feedback page: {error}</p>;

  return (
    <div className="set-narrow page-set">
      <SectionHead
        icon="comments"
        title="Feedback page"
        text="Customers pick Suggestion or Complaint and write it. Messages arrive in the dashboard's FEEDBACK tab, for the branch the link belongs to."
      />
      {missing && <DatabaseSetup />}

      <PageLinks route={FEEDBACK_PAGE} branches={branches} mainHint="Messages go to the main branch." />

      <section className="panel set-card page-card">
        <Switch
          checked={draft.enabled}
          onChange={(enabled) => setDraft({ enabled })}
          title="Take suggestions and complaints"
          text={
            draft.enabled
              ? "The page is open. The reviews page links to it."
              : "Off: the page says it isn't available and the reviews page hides its link."
          }
        />
      </section>

      {FIELDS.map(([title, fields]) => (
        <section className="panel set-card page-card" key={title} aria-label={title}>
          <h3 className="page-card-title">{title}</h3>
          <div className="page-fields">
            {fields.map(([key, label, max]) => (
              <TextField
                key={key}
                label={label}
                value={draft[key]}
                maxLength={max}
                placeholder={FEEDBACK_PAGE_DEFAULTS[key]}
                hint={draft[key].trim() ? undefined : "Empty: the original wording is used."}
                onChange={(event) => setDraft({ [key]: event.target.value })}
              />
            ))}
          </div>
        </section>
      ))}

      <SaveBar draft={page} notify={notify} savedText="Feedback page saved. Customers see it the next time they open it." />
    </div>
  );
}
