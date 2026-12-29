// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the bucket. The white card is the front of its red and white bucket, with the fried chicken piled over the rim.
// (tenants/_template/figures.js explains each line)
import bucket from "./icons/bucket.svg";
import crunch from "./icons/crunch.svg";
import heap from "./icons/heap.svg";
import mark from "./icons/mark.svg";

export const FIGURES = null;

export const SCENE = {
  wall: "linear-gradient(180deg, #fff, #f6efe9 calc(100% - 172px), #b90a22 0, #da0f2b)",
  card: { background: "#fffdfb", borderColor: "rgba(120, 20, 30, .14)", borderRadius: 24, boxShadow: "0 14px 24px -14px rgba(90, 8, 18, .65), 0 2px 6px rgba(90, 8, 18, .14)" },
  room: [164, 34, 84],
  pad: [56, 17, 14],
  width: 360,
  art: [
    { src: heap, style: { left: "calc(50% - 171px)", bottom: "calc(100% + 4px)", width: 342 } },
    { src: crunch, style: { right: -6, top: -140, width: 40 } },
    { style: { inset: "20px -8px -54px", borderRadius: 14, boxShadow: "0 18px 26px rgba(70, 4, 14, .45)" } },
    {
      style: {
        inset: "-26px -18px -56px",
        clipPath: "polygon(0 0, 100% 0, 97% calc(100% - 14px), 96.2% calc(100% - 6px), 94.6% 100%, 5.4% 100%, 3.8% calc(100% - 6px), 3% calc(100% - 14px))",
        background:
          "linear-gradient(90deg, rgba(70, 20, 20, .2), rgba(70, 20, 20, 0) 10% 90%, rgba(70, 20, 20, .2)), repeating-linear-gradient(90deg, #da0f2b 0 calc(100% / 9), #fff 0 calc(200% / 9))",
      },
    },
    { style: { inset: "-38px -25px auto", height: 20, borderRadius: 10, background: "linear-gradient(180deg, #fff, #f3ece6 55%, #d9cec6)", boxShadow: "0 5px 8px -2px rgba(70, 20, 20, .4)" } },
  ],
  logo: { style: { height: 87.7, margin: "-8px auto" } },
  say: { margin: "14px auto 15px", fontSize: 24, fontWeight: 800, lineHeight: 1.2, letterSpacing: "-.025em", whiteSpace: "nowrap", color: "#da0f2b" },
  thanks: { fontSize: 38, fontWeight: 800, letterSpacing: "-.025em", color: "#da0f2b" },
  badge: bucket,
  mark,
  script: "'Poppins'",
  letters: "Poppins",
};
