import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <main className="login-page">
      <div className="login-visual">
        <Link href="/" className="login-brand"><BrandMark /></Link>
        <div className="login-visual-copy">
          <span className="eyebrow"><span className="eyebrow-line" /> ATME CAMPUS PILOT</span>
          <h1>A little care<br />goes a <span>long way.</span></h1>
          <p>Sign in to explore the JeevaSetu Week 1 demo and its local food-sharing workflow.</p>
        </div>
        <div className="login-visual-foot"><span>⌁</span> A bridge from surplus to shared wellbeing.</div>
      </div>
      <section className="login-panel">
        <Link href="/" className="back-link">← Back to home</Link>
        <div className="login-card">
          <span className="eyebrow"><span className="eyebrow-line" /> DEMO ACCESS</span>
          <h2>Welcome to JeevaSetu</h2>
          <p className="login-intro">Choose a role to preview its pilot dashboard.</p>
          <LoginForm />
          <div className="login-divider"><span>Week 1 preview</span></div>
          <p className="login-disclaimer">This temporary role selector is for development only. Firebase Authentication will be configured in a later project week.</p>
        </div>
        <span className="login-copyright">ATME College of Engineering · Mini-project</span>
      </section>
    </main>
  );
}
