export function HeroBrandLogo() {
  return (
    <div
      className="hero-main-logo"
      role="img"
      aria-label="JeevaSetu, Bridge of Life. Connecting food donors, NGOs, and organic recovery."
    >
      <svg
        className="hero-main-logo-symbol"
        viewBox="0 0 520 286"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <g className="hero-main-logo-people">
          <circle cx="55" cy="174" r="28" fill="#e5efe3" stroke="#a8bea5" strokeWidth="2.5" />
          <circle cx="55" cy="167" r="6" fill="#1d503a" />
          <path d="M41 185c2-8 7-12 14-12s12 4 14 12" stroke="#1d503a" strokeWidth="4" strokeLinecap="round" />
          <circle cx="465" cy="174" r="28" fill="#e5efe3" stroke="#a8bea5" strokeWidth="2.5" />
          <circle cx="465" cy="167" r="6" fill="#1d503a" />
          <path d="M451 185c2-8 7-12 14-12s12 4 14 12" stroke="#1d503a" strokeWidth="4" strokeLinecap="round" />
        </g>

        <g className="hero-main-logo-bowl">
          <path
            d="M229 47h62c-2 23-13 36-31 36s-29-13-31-36Z"
            fill="#f3edda"
            stroke="#1d503a"
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path
            d="M238 47c5-12 13-15 22-8 8-10 18-6 22 8-3 13-11 20-22 20s-19-7-22-20Z"
            fill="#6f9468"
          />
          <path d="M260 62c0-10 5-16 13-19" stroke="#1d503a" strokeWidth="3" strokeLinecap="round" />
          <path d="M260 83v15" stroke="#1d503a" strokeWidth="4" strokeLinecap="round" />
        </g>

        <path
          className="hero-main-logo-bridge"
          pathLength="1"
          d="M78 222c36-91 98-124 182-124s146 33 182 124"
          stroke="#17432f"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          className="hero-main-logo-deck"
          pathLength="1"
          d="M68 222h384"
          stroke="#17432f"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          className="hero-main-logo-supports"
          d="M154 224v39m106-39v47m106-47v39"
          stroke="#17432f"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M48 266c61-8 126 7 190 0s132-8 234 0"
          stroke="#789779"
          strokeWidth="4"
          strokeLinecap="round"
        />

        <g className="hero-main-logo-leaf hero-main-logo-leaf-left">
          <path d="M95 266c-15-1-23-9-23-24 16-1 26 7 23 24Z" fill="#557f5b" />
          <path d="m88 267 15-17" stroke="#1d503a" strokeWidth="2.5" strokeLinecap="round" />
        </g>
        <g className="hero-main-logo-leaf hero-main-logo-leaf-right">
          <path d="M425 266c15-1 23-9 23-24-16-1-26 7-23 24Z" fill="#557f5b" />
          <path d="m432 267-15-17" stroke="#1d503a" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      </svg>
      <span className="hero-main-logo-copy">
        <span className="hero-main-logo-wordmark">
          Jeeva<span>Setu</span>
        </span>
        <span className="hero-main-logo-tagline">Bridge of Life</span>
      </span>
    </div>
  );
}
