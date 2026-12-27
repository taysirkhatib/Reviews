// STEP 2: the same rating page in three shops' own designs. Every colour is a name from styles/palette.css.
import { PATHS } from "../../ui/icons.js";

const RESTAURANT = {
  name: "Your restaurant",
  icon: "food",
  ratings: [5, 4, 5],
  corners: 6, // of its button
  colors: { page: "night-deep", row: "night", edge: "night-light", text: "page", star: "gold", off: "night-edge", logo: "brass-light", onLogo: "ink", onButton: "white" },
};
const GRILL = {
  name: "Your grill",
  icon: "flame",
  ratings: [4, 5, 5],
  corners: 3,
  colors: { page: "red", band: "red-dark", row: "red-light", edge: "red-light", text: "lamp-pale", star: "gold-light", off: "red-dark", logo: "gold-light", onLogo: "red-dark", button: "gold-light", onButton: "red-dark" },
};
const CAFE = {
  name: "Your café",
  icon: "coffee",
  ratings: [5, 5, 4],
  corners: 10,
  colors: { page: "paper", band: "peach-light", row: "white", edge: "line-strong", text: "wood-2", star: "accent-light", off: "line-strong", logo: "accent-deep", onLogo: "white", button: "accent-deep", onButton: "white" },
};

// isMain: the one in the middle, a little bigger
function Page({ name, icon, ratings, corners, colors, isMain }) {
  const [width, height] = isMain ? [108, 208] : [94, 182];
  const middle = width / 2;
  const right = width - 5; // the edge of the screen
  const color = (part) => `var(--${colors[part]})`;
  return (
    <>
      <rect width={width} height={height} rx="17" fill="var(--night-deep)" stroke="var(--night-edge)" strokeWidth="1.5" />
      <rect x="5" y="5" width={width - 10} height={height - 10} rx="13" fill={color("page")} />
      {colors.band && (
        <path d={`M5 40V18a13 13 0 0 1 13-13H${right - 13}a13 13 0 0 1 13 13V40q${5 - middle} 16 ${10 - width} 0z`} fill={color("band")} />
      )}
      <circle cx={middle} cy="38" r="16" fill={color("logo")} />
      <path
        transform={`translate(${middle - 9} 29) scale(.75)`}
        d={PATHS[icon]}
        fill="none"
        stroke={color("onLogo")}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x={middle} y="68" fontSize="10" fontWeight="800" fill={color("text")}>
        {name}
      </text>
      {ratings.map((count, row) => {
        const y = isMain ? 78 + row * 25 : 75 + row * 23.5;
        return (
          <g key={row}>
            <rect x="13" y={y} width={width - 26} height="20" rx="6" fill={color("row")} stroke={color("edge")} />
            <rect x="18" y={y + 8} width={isMain ? 16 : 9} height="4" rx="2" fill={color("text")} opacity=".55" />
            {[0, 1, 2, 3, 4].map((star) => (
              <path
                transform={`translate(${right - 56 + star * 9} ${y + 5.5}) scale(.375)`}
                d={PATHS.star}
                fill={color(star < count ? "star" : "off")}
                key={star}
              />
            ))}
          </g>
        );
      })}
      <rect x="13" y={height - 34} width={width - 26} height="21" rx={corners} fill={colors.button ? color("button") : "url(#paint-button)"} />
      <text x={middle} y={height - 20} fontSize="9.5" fill={color("onButton")}>
        Send
      </text>
    </>
  );
}

export default function RatePages() {
  return (
    <>
      <ellipse className="step-shade" cy="262" rx="120" ry="8" />
      <g transform="translate(-118 82) rotate(-9 47 172)">
        <Page {...GRILL} />
      </g>
      <g transform="translate(24 82) rotate(9 47 172)">
        <Page {...CAFE} />
      </g>
      <g transform="translate(-54 56)">
        <Page {...RESTAURANT} isMain />
      </g>
    </>
  );
}
