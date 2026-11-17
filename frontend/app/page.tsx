import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

const roles = [
  { title: "Donors", description: "Share surplus food from your kitchen.", number: "01" },
  { title: "Inspectors", description: "Record the human suitability check.", number: "02" },
  { title: "NGO partners", description: "Collect and distribute suitable food.", number: "03" },
  { title: "Recovery partners", description: "Give organic waste a next life.", number: "04" },
];

export default function Home() {
  return (
    <main className="landing-page">
      <header className="landing-nav">
        <Link href="/" aria-label="JeevaSetu home"><BrandMark /></Link>
        <nav aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <Link className="button button-primary nav-cta" href="/login">Open pilot <span>→</span></Link>
        </nav>
      </header>

      <section className="hero-section">
        <div className="hero-content">
          <span className="eyebrow"><span className="eyebrow-line" /> A CAMPUS-ROOTED PILOT</span>
          <h1>Good food finds<br />a <span>way forward.</span></h1>
          <p className="hero-copy">
            A thoughtful bridge between surplus food, local communities, and
            organic recovery — starting at ATME College of Engineering.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/login">Explore the pilot <span>→</span></Link>
            <a className="text-link" href="#how-it-works">See how it works <span>↓</span></a>
          </div>
          <div className="pilot-caption"><span className="pilot-pulse" /> Small-scale pilot · ATME campus & nearby area</div>
        </div>
        <div className="hero-art" aria-label="A bridge connecting people and nature">
          <div className="art-sun" />
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-bridge">
            <svg viewBox="0 0 600 320" role="img" aria-label="Illustration of a bridge, shared meal, and growing leaves">
              <path d="M0 238c80-7 126-8 197-1 75 8 122 9 204 0 79-9 134-8 199-1v84H0z" fill="#dce8d9" />
              <path d="M31 221h539M76 220c47-111 109-166 195-166s148 55 195 166" fill="none" stroke="#28624a" strokeWidth="8" strokeLinecap="round" />
              <path d="M119 217v72m85-121v123m87-137v139m86-124v122m83-74v71" fill="none" stroke="#28624a" strokeWidth="6" strokeLinecap="round" />
              <path d="M0 291c106-14 186 14 287 0s192-12 313 1" fill="none" stroke="#89a88a" strokeWidth="3" strokeLinecap="round" />
              <path d="M70 285c5-23 13-33 25-41m-9 14c-18-1-26-8-29-20 18-3 29 5 29 20Zm8-11c1-18 10-28 25-32 2 17-6 28-25 32Z" fill="#6f9877" />
              <path d="M519 285c-5-23-13-33-25-41m9 14c18-1 26-8 29-20-18-3-29 5-29 20Zm-8-11c-1-18-10-28-25-32-2 17 6 28 25 32Z" fill="#6f9877" />
              <circle cx="299" cy="31" r="13" fill="#e1ae62" />
              <path d="M269 103c10-20 20-30 30-30s20 10 30 30c-19 12-41 12-60 0Z" fill="#d69a58" />
              <path d="M274 103c7 18 42 18 49 0" fill="none" stroke="#bd7641" strokeWidth="4" strokeLinecap="round" />
            </svg>
          </div>
          <div className="art-note"><span>01</span> A shared path from surplus to support</div>
          <div className="floating-leaf leaf-a" aria-hidden="true">✳</div>
          <div className="floating-leaf leaf-b" aria-hidden="true">✳</div>
        </div>
        <div className="hero-bottom-line" />
      </section>

      <section className="purpose-strip">
        <div className="purpose-mark" aria-hidden="true">“</div>
        <p><strong>JeevaSetu</strong> means a bridge that connects life and people — built with care, not just code.</p>
        <span>01 / THE IDEA</span>
      </section>

      <section className="roles-section" id="how-it-works">
        <div className="section-intro">
          <span className="eyebrow"><span className="eyebrow-line" /> ONE LOCAL FOOD LOOP</span>
          <h2>Every hand-off<br />has a <span>place.</span></h2>
          <p>When food is not suitable for people, it leaves the edible-food pathway and can be referred for organic recovery.</p>
        </div>
        <div className="role-grid">
          {roles.map((role) => (
            <article className="role-card" key={role.number}>
              <span>{role.number}</span>
              <h3>{role.title}</h3>
              <p>{role.description}</p>
              <span className="role-card-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
      </section>

      <section className="human-note">
        <span className="human-note-icon">✓</span>
        <div>
          <strong>Food safety stays human.</strong>
          <p>An authorized human inspector records whether a listing is suitable. JeevaSetu does not use AI to decide if food is safe to eat.</p>
        </div>
        <Link href="/login" className="text-link">View the demo <span>→</span></Link>
      </section>

      <footer className="landing-footer">
        <BrandMark />
        <span>Built for a small-scale campus pilot · ATME College of Engineering</span>
        <Link href="/login">Open the pilot <span>→</span></Link>
      </footer>
    </main>
  );
}
