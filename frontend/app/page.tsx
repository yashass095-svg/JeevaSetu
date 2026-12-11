import Link from "next/link";
import { JeevaSetuLogo } from "@/components/jeeva-setu-logo";
import { HeroBrandLogo } from "@/components/hero-brand-logo";
import { WorkflowStepper } from "@/components/workflow-stepper";
import type { UserRole } from "@/types";

const roles = [
  {
    role: "donor",
    title: "Donor",
    description: "List surplus from a canteen, hostel, event, or local shop.",
  },
  {
    role: "inspector",
    title: "Inspector",
    description: "Record the human inspection and suitability decision.",
  },
  {
    role: "ngo",
    title: "NGO partner",
    description: "Find suitable listings and coordinate local pickup.",
  },
  {
    role: "recovery",
    title: "Recovery partner",
    description: "Receive unsuitable organic material for recovery.",
  },
  {
    role: "admin",
    title: "Administrator",
    description: "Oversee pilot activity, partners, and impact.",
  },
] satisfies Array<{
  role: UserRole;
  title: string;
  description: string;
}>;

function RoleIcon({ role }: { role: UserRole }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {role === "donor" && (
        <>
          <path d="M20.5 8.8c0 5.1-8.5 10-8.5 10s-8.5-4.9-8.5-10A4.6 4.6 0 0 1 12 6.1a4.6 4.6 0 0 1 8.5 2.7Z" />
          <path d="M12 18.8v-4.4" />
        </>
      )}
      {role === "inspector" && (
        <>
          <circle cx="10.5" cy="10.5" r="6.3" />
          <path d="m15.2 15.2 5 5" />
          <path d="m8.2 10.5 1.6 1.6 3.2-3.3" />
        </>
      )}
      {role === "ngo" && (
        <>
          <circle cx="9" cy="8" r="3" />
          <circle cx="17" cy="9" r="2.4" />
          <path d="M3.5 19v-1.2A5.5 5.5 0 0 1 9 12.3a5.5 5.5 0 0 1 5.5 5.5V19Z" />
          <path d="M15.5 13a4.4 4.4 0 0 1 5 4.4V19h-4" />
        </>
      )}
      {role === "recovery" && (
        <>
          <path d="m7.2 5.2 2.4-2.4 2.4 2.4" />
          <path d="M9.6 3v5.1a4 4 0 0 1-4 4H4" />
          <path d="m17.8 8.4 3.2.9-.9 3.2" />
          <path d="m21 9.3-4.4 2.5a4 4 0 0 1-5.5-1.5l-.8-1.4" />
          <path d="m10 19.5-2.7 1.6-1.6-2.7" />
          <path d="m7.3 21.1 4.4-2.5a4 4 0 0 0 1.5-5.5l-.8-1.4" />
        </>
      )}
      {role === "admin" && (
        <>
          <path d="m12 3 7 3v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6Z" />
          <path d="m9 11.5 2 2 4-4" />
        </>
      )}
    </svg>
  );
}

export default function Home() {
  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link href="/" aria-label="JeevaSetu home">
          <JeevaSetuLogo variant="horizontal" className="jeeva-logo-nav" />
        </Link>
        <nav aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#roles">Who it serves</a>
          <Link className="button button-primary nav-cta" href="/#roles">
            Open the pilot <span aria-hidden="true">→</span>
          </Link>
        </nav>
      </header>

      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-content">
          <span className="eyebrow">
            <span className="eyebrow-line" /> A LOCAL FOOD-RESCUE PILOT
          </span>
          <h1 id="hero-title">
            Good food finds
            <br />
            a <span>way forward.</span>
          </h1>
          <p className="hero-copy">
            JeevaSetu is an intelligent food redistribution and sustainable
            organic waste management system, connecting surplus food with
            nearby people and recovery partners.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/#roles">
              Explore JeevaSetu <span aria-hidden="true">→</span>
            </Link>
            <a className="text-link" href="#how-it-works">
              Follow the journey <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="pilot-caption">
            <span className="pilot-pulse" />
            Small locality pilot · ATME College of Engineering
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration of a bridge connecting people and nature">
          <div className="art-sun" />
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-bridge">
            <HeroBrandLogo />
          </div>
          <div className="art-note">
            <span>01</span> A shared path from surplus to support
          </div>
          <span className="floating-leaf leaf-a" aria-hidden="true">✳</span>
          <span className="floating-leaf leaf-b" aria-hidden="true">✳</span>
        </div>
        <div className="hero-bottom-line" />
      </section>

      <section className="human-note" aria-labelledby="human-review-title">
        <span className="human-note-icon" aria-hidden="true">✓</span>
        <div>
          <strong id="human-review-title">Food safety stays human.</strong>
          <p>
            An authorized human inspector records suitability before any food
            is offered to an NGO. AI supports decisions only; JeevaSetu never
            certifies food as safe from images or predictions.
          </p>
        </div>
        <span className="human-note-tag">HUMAN REVIEW REQUIRED</span>
      </section>

      <section className="workflow-section" id="how-it-works">
        <div className="section-intro">
          <span className="eyebrow">
            <span className="eyebrow-line" /> ONE LOCAL FOOD LOOP
          </span>
          <h2>
            Care at every
            <br />
            <span>hand-off.</span>
          </h2>
          <p>
            Every listing follows a clear, human-led path. Unsuitable organic
            material leaves the edible-food workflow and can enter recovery.
          </p>
        </div>
        <WorkflowStepper />
      </section>

      <section className="roles-section" id="roles">
        <div className="section-intro">
          <span className="eyebrow">
            <span className="eyebrow-line" /> BUILT FOR THE LOCALITY
          </span>
          <h2>
            A bridge made
            <br />
            for <span>everyone.</span>
          </h2>
          <p>
            From campus kitchens and neighborhood retailers to verified NGOs
            and organic recovery partners.
          </p>
        </div>
        <div className="role-login-grid">
          {roles.map((item) => (
            <Link
              className="role-login-card"
              href={`/login?role=${item.role}`}
              key={item.role}
            >
              <span className="role-login-icon">
                <RoleIcon role={item.role} />
              </span>
              <span className="role-login-title">{item.title}</span>
              <span className="role-login-description">{item.description}</span>
              <span className="role-login-action">
                Continue <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="purpose-strip">
        <span className="purpose-mark" aria-hidden="true">“</span>
        <p>
          <strong>JeevaSetu</strong> means “bridge of life” — a connection built
          with care, trust, and shared responsibility.
        </p>
        <span>THE IDEA</span>
      </section>

      <footer className="landing-footer">
        <JeevaSetuLogo variant="document" animated={false} />
        <span>
          VTU B.E. mini project · Department of Computer Science and Design
        </span>
        <Link href="/#roles">Open the pilot <span aria-hidden="true">→</span></Link>
      </footer>
    </main>
  );
}
