// Steps 3 and 4 happen under an arch: the picture is cut to it, and two fine lines run around it
export const ARCH = "M20 238V112C20 50 70 14 145 14S270 50 270 112V238z";

export default function UnderArch({ id, children }) {
  return (
    <>
      <clipPath id={id}>
        <path d={ARCH} />
      </clipPath>
      <g fill="none" stroke="var(--brand-soft)">
        <path d="M11 238V112C11 44 66 5 145 5S279 44 279 112V238" strokeWidth="1.3" opacity=".75" />
        <path d="M3 238V112C3 38 62-3 145-3S287 38 287 112V238" strokeWidth="1.1" opacity=".45" />
      </g>
      <g clipPath={`url(#${id})`}>{children}</g>
    </>
  );
}
