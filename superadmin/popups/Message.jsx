import { useState } from "react";
import { change } from "../lib/ask";
import { can } from "../lib/me";
import { MESSAGES, phoneText, whatsappLink, whatsappNumber } from "../lib/messages";
import { Seg, TextArea } from "../ui/Form";
import { Button, LinkButton } from "../ui/Parts";
import { openPopup, Popup } from "../ui/Popup";
import { copy } from "../ui/Qr";

// A MESSAGE that opens in WhatsApp ready to send, or is copied. Nothing is sent from here.
// say("reminder", "Payment reminder", shop): one of lib/messages.js to a shop's owner, in the language they were last written to in
export const say = (kind, title, shop, ...more) => openPopup(<Message key={kind} title={title} shop={shop} write={(lang) => MESSAGES[kind](shop, lang, ...more)} />);
export const sayTo = (name, title, text) => openPopup(<Message title={title} name={name} write={() => text} />);

function Message({ title, shop, name, write }) {
  const [lang, setLang] = useState(shop?.speaks || "en");
  const [text, setText] = useState(() => write(lang));
  function speak(next) {
    setLang(next);
    setText(write(next));
    // kept for the next message to this owner
    if (can("full")) change("superadmin_save", { shop: shop.id, part: "details", changes: { speaks: next } });
  }
  return (
    <Popup
      title={title}
      no=""
      buttons={
        <>
          <Button kind="line" icon="copy" onClick={() => copy(text)}>
            Copy
          </Button>
          <LinkButton icon="whatsapp" href={whatsappLink(whatsappNumber(shop), text)} target="_blank" rel="noopener">
            Open WhatsApp
          </LinkButton>
        </>
      }
    >
      <div className="to">
        <p className="soft">To {shop ? `${shop.owner}, ${phoneText(shop) || "no number saved"}` : name}</p>
        {shop && (
          <Seg
            label="Language"
            value={lang}
            onChange={speak}
            options={[
              ["en", "English"],
              ["ar", "Arabic"],
            ]}
          />
        )}
      </div>
      <TextArea rows="8" aria-label="Message" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} value={text} onChange={setText} />
    </Popup>
  );
}
