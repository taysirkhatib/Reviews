import { useEffect, useState } from "react";
import { downloadQrCard } from "../../src/core/qrCard";
import { printColours } from "../../src/core/look";
import { call } from "../lib/api";
import { codesOf, kindsOf, linkOf, lookOf } from "../lib/shops";
import { isEmail, MIN_PASSWORD, newPassword } from "../lib/text";
import { Field, Group, Input } from "../ui/Form";
import { Button } from "../ui/Parts";
import Qr, { copy } from "../ui/Qr";
import WorkButton from "../ui/WorkButton";

// WHAT SEVERAL POP-UPS SHARE

const inLook = (shop, card) => {
  const look = lookOf(shop);
  return {
    ...card,
    brand: { name: look.title || shop.name, subtitle: look.subtitle, logo: look.logo },
    colours: printColours(look),
    fonts: { body: "Montserrat, Cairo, sans-serif", brand: `'${look.font}', Montserrat, Cairo, serif` },
  };
};
// a QR code, its link to copy, and its picture: a card to print in the shop's look (`card`: what it says, src/core/qrCard.js),
// or what `download` saves
export function Code({ shop, link, name, card, download = () => downloadQrCard(inLook(shop, { link, ...card })) }) {
  return (
    <figure>
      <Qr text={link} />
      <figcaption>{name}</figcaption>
      <div>
        <Button kind="line small" onClick={() => copy(link)}>
          Copy link
        </Button>
        <WorkButton kind="line small" work={download}>
          Download
        </WorkButton>
      </div>
    </figure>
  );
}

// the one or two codes of a branch
export function BranchCodes({ shop, branch }) {
  const kinds = kindsOf(shop);
  return (
    <div className="qrs">
      {codesOf(kinds).map(([type, name]) => (
        <Code
          key={type}
          shop={shop}
          link={linkOf(shop, branch, type)}
          name={name}
          card={{ branchName: branch.name, kind: type && name.toUpperCase(), fileName: `${[shop.slug, branch.code, type].filter(Boolean).join("-")}-qr.png` }}
        />
      ))}
    </div>
  );
}

// the name a shop's login signs in with (src/core/usernames.js)
export const Username = ({ label = "Username", onChange, ...rest }) => (
  <Field label={label}>
    <Input autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={40} onChange={(typed) => onChange(typed.toLowerCase().replace(/\s/g, ""))} {...rest} />
  </Field>
);

// "This email is used by …": asked a moment after the typing stops. `but`: the admin that is being changed
export function useTaken(email, but = null) {
  const [found, setFound] = useState({ email: "", by: "" });
  const typed = email.trim().toLowerCase();
  useEffect(() => {
    if (!isEmail(typed)) return undefined;
    let here = true;
    const timer = setTimeout(async () => {
      const { data } = await call("superadmin_email_user", { email: typed, but });
      if (here) setFound({ email: typed, by: data || "" });
    }, 300);
    return () => {
      here = false;
      clearTimeout(timer);
    };
  }, [typed, but]);
  return found.by && found.email === typed ? `This email is used by ${found.by}` : "";
}

// a login's password: typed here, or one that is suggested (each press another one). No spaces: it is sent in a message
export const PasswordBox = ({ label = "Password", value, onChange }) => (
  <Group label={label}>
    <span className="pre">
      <Input
        aria-label={label}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck="false"
        maxLength={72}
        placeholder={`${MIN_PASSWORD}+ characters`}
        value={value}
        onChange={(typed) => onChange(typed.replace(/\s/g, ""))}
      />
      <Button kind="text small" aria-label="Suggest a password" onClick={() => onChange(newPassword())}>
        Suggest
      </Button>
    </span>
  </Group>
);
