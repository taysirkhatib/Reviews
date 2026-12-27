// STEP 3: the low rating as it lands on the phone
import { PATHS } from "../../ui/icons.js";

export default function Alert() {
  return (
    <>
      <ellipse className="step-shade" cy="262" rx="82" ry="8" />
      <rect x="-57" y="50" width="114" height="214" rx="20" fill="var(--night-deep)" stroke="var(--night-edge)" strokeWidth="1.5" />
      <rect x="-52" y="55" width="104" height="204" rx="16" fill="url(#paint-locked)" />
      <rect x="-15" y="61" width="30" height="8" rx="4" fill="var(--night-deep)" />
      <text y="102" fontSize="27" fontWeight="800" fill="var(--paper)">
        8:42
      </text>
      <g className="step-alert">
        <ellipse cy="226" rx="98" ry="9" fill="var(--night-deep)" opacity=".35" />
        <rect x="-109" y="122" width="218" height="102" rx="16" fill="var(--paper)" />
        <rect x="-95" y="137" width="42" height="42" rx="12" fill="var(--red-light)" />
        <text x="-81" y="164" fontSize="18" fontWeight="800" fill="var(--white)">
          2
        </text>
        <path transform="translate(-74 150.5) scale(.583)" d={PATHS.star} fill="var(--gold-light)" />
        <text className="to-right" x="-41" y="154" fontSize="16" fontWeight="800" fill="var(--ink)">
          Low rating
        </text>
        <text className="to-left" x="95" y="153" fontSize="12" fill="var(--muted)">
          now
        </text>
        <text className="to-right" x="-41" y="173" fontSize="12.5" fill="var(--muted)">
          Hamra, table 7
        </text>
        <text className="to-right" x="-95" y="205" fontSize="14" fill="var(--ink)">
          “The food was cold.”
        </text>
      </g>
    </>
  );
}
