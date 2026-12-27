import { SAY_MAX } from "../../src/core/words";
import { usePick } from "../lib/picks";
import { readShopWords } from "../lib/start";
import { Input, Seg } from "../ui/Form";
import { Button, Card } from "../ui/Parts";
import { changedBy, Editor, useDraft, useSettings } from "./draft";
import { MOODS, Phone, RatingPage } from "./Preview";
import { PartHead } from "./parts";

// RATING PAGE > WORDS: the page's own words, in English and Arabic. The preview follows the box that is typed in
export default function Words({ shop }) {
  const { data, settings, waiting } = useSettings(shop);
  return (
    <>
      <PartHead shop={shop} section="words">
        {changedBy(data?.changed.words)}
      </PartHead>
      {waiting || <WordsEditor shop={shop} settings={settings} at={data.now} />}
    </>
  );
}

// [its name in the saved words, its name here, what the preview shows meanwhile, how long it may be]
const FORM = [
  ["good", "Beside the phone box, after good stars", "good", 90],
  ["low", "Beside the phone box, after low stars", "low", 90],
  ["send", "Button", "good", 28],
];
const AFTER = [
  ["thanks", "Title", "done", 28],
  ["text", "Line under it", "done", SAY_MAX],
  ["soon", "Only after low stars", "done", SAY_MAX],
];
const LINE_MAX = 40;
const EVERY = [...FORM, ...AFTER].map(([key]) => key);

export const languageSeg = (lang, setLang) => (
  <Seg
    label="Preview language"
    value={lang}
    onChange={setLang}
    options={[
      ["en", "English"],
      ["ar", "Arabic"],
    ]}
  />
);

function WordsEditor({ shop, settings, at }) {
  const draft = useDraft({
    shop,
    part: "words",
    saved: settings.words,
    at,
    send: (words) => ({ words }),
    problem: (v) => ([v.line, ...EVERY.map((key) => v[key][0])].some((text) => !text.trim()) ? "A line has no words in English" : ""),
  });
  const { v: words, set } = draft;
  const [lang, setLang] = usePick("preview/lang", "en");
  const [mood, setMood] = usePick("words/mood", "good");
  const row = ([key, name, shows, max]) => (
    <li key={key}>
      <b>{name}</b>
      <div className="grid2">
        {[0, 1].map((i) => (
          <Input
            key={i}
            aria-label={`${name}, in ${i ? "Arabic" : "English"}`}
            maxLength={max}
            {...(i && { dir: "rtl", lang: "ar" })}
            value={words[key][i]}
            onFocus={() => {
              setMood(shows);
              setLang(i ? "ar" : "en");
            }}
            onChange={(text) => set({ [key]: i ? [words[key][0], text] : [text, words[key][1]] })}
          />
        ))}
      </div>
    </li>
  );
  return (
    <Editor
      draft={draft}
      acts={languageSeg(lang, setLang)}
      preview={
        <>
          <Seg className="wide" label="Preview" value={mood} onChange={setMood} options={MOODS} />
          <Phone look={settings.look} effect={settings.effect} slug={shop.slug}>
            <RatingPage settings={{ ...settings, words }} name={shop.name} lang={lang} mood={mood} />
          </Phone>
        </>
      }
    >
      <Card className="flush" title="On the rating page">
        <ul className="boxes words">
          <li>
            <b>Under the name</b>
            <Input aria-label="Under the name" maxLength={LINE_MAX} value={words.line} onFocus={() => setMood("good")} onChange={(line) => set({ line })} />
          </li>
          {FORM.map(row)}
        </ul>
      </Card>
      <Card className="flush" title="After sending">
        <ul className="boxes words">{AFTER.map(row)}</ul>
      </Card>
      <p>
        <Button kind="line" icon="undo" onClick={() => set(readShopWords(shop.slug, null))}>
          Original words
        </Button>
      </p>
    </Editor>
  );
}
