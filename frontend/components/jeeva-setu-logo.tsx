import type { CSSProperties } from "react";

export type JeevaSetuLogoVariant =
  | "horizontal"
  | "compact"
  | "sidebar"
  | "document";

export function JeevaSetuLogo({
  variant = "horizontal",
  animated = true,
  tone = "light",
  className = "",
}: {
  variant?: JeevaSetuLogoVariant;
  animated?: boolean;
  tone?: "light" | "dark";
  className?: string;
}) {
  const classes = [
    "brand-lockup",
    "jeeva-logo",
    `jeeva-logo-${variant}`,
    `jeeva-logo-${tone}`,
    animated ? "jeeva-logo-animated" : "jeeva-logo-static",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const logoVariables = {
    "--logo-accent": tone === "dark" ? "#a9c99a" : "#6f946b",
    "--logo-forest": tone === "dark" ? "#c5dcba" : "#1d503a",
    "--logo-bowl": tone === "dark" ? "#385344" : "#f3edda",
  } as CSSProperties;

  return (
    <span
      className={classes}
      role="img"
      aria-label="JeevaSetu — Bridge of Life"
      style={logoVariables}
    >
      <span className="brand-icon jeeva-logo-mark" aria-hidden="true">
        <svg
          className="jeeva-logo-symbol"
          viewBox="0 0 100 82"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          focusable="false"
        >
          <path
            className="jeeva-logo-bowl"
            d="M39 9H61C60 17 56 22 50 22C44 22 40 17 39 9Z"
            fill="var(--logo-bowl)"
            stroke="var(--logo-forest)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            className="jeeva-logo-food"
            d="M43 9C45 5 48 5 50 8C53 4 57 6 58 9C57 14 54 17 50 17C46 17 43 14 43 9Z"
            fill="var(--logo-accent)"
          />
          <path
            className="jeeva-logo-food-stem"
            d="M50 14C50 10 52 8 55 7"
            stroke="var(--logo-forest)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            className="jeeva-logo-bridge-line"
            pathLength="1"
            d="M9 58C18 36 32 27 50 27C68 27 82 36 91 58"
            stroke="var(--logo-forest)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            className="jeeva-logo-bridge-line jeeva-logo-bridge-deck"
            pathLength="1"
            d="M7 58H93"
            stroke="var(--logo-forest)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            className="jeeva-logo-supports"
            d="M27 59V72M50 59V75M73 59V72"
            stroke="#1d503a"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <g className="jeeva-logo-leaves-grow">
            <g className="jeeva-logo-leaves-sway">
              <path
                d="M18 75C11 75 8 71 8 65C15 64 19 68 18 75Z"
                fill="var(--logo-accent)"
              />
              <path
                d="M82 75C89 75 92 71 92 65C85 64 81 68 82 75Z"
                fill="var(--logo-accent)"
              />
              <path
                d="M14 77L23 71M86 77L77 71"
                stroke="var(--logo-forest)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </g>
        </svg>
      </span>
      {variant !== "compact" && (
        <span className="jeeva-logo-copy" aria-hidden="true">
          <span className="brand-name">
            Jeeva<span>Setu</span>
          </span>
          <span className="brand-tagline">Bridge of Life</span>
        </span>
      )}
    </span>
  );
}
