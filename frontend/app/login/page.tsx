import Link from "next/link";
import { JeevaSetuLogo } from "@/components/jeeva-setu-logo";
import { LoginForm } from "@/components/login-form";
import type { UserRole } from "@/types";

const roleLabels: Record<UserRole, string> = {
  donor: "Donor",
  inspector: "Inspector",
  ngo: "NGO Partner",
  recovery: "Recovery Partner",
  admin: "Administrator",
};

const validRoles = new Set<string>(Object.keys(roleLabels));

function isUserRole(value: string): value is UserRole {
  return validRoles.has(value);
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  const { role } = await searchParams;
  const selectedRole =
    typeof role === "string" && isUserRole(role) ? role : null;

  return (
    <main className="login-page">
      <div className="login-visual">
        <Link href="/" className="login-brand">
          <JeevaSetuLogo variant="horizontal" />
        </Link>
        <div className="login-visual-copy">
          <span className="eyebrow"><span className="eyebrow-line" /> ATME CAMPUS PILOT</span>
          <h1>A little care<br />goes a <span>long way.</span></h1>
          <p>Sign in to coordinate food sharing and follow every hand-off in the JeevaSetu pilot.</p>
        </div>
        <div className="login-visual-foot"><span>⌁</span> A bridge from surplus to shared wellbeing.</div>
      </div>
      <section className="login-panel">
        <Link href="/" className="back-link">← Back to home</Link>
        <div className="login-card">
          <span className="eyebrow"><span className="eyebrow-line" /> ACCOUNT ACCESS</span>
          <h2>Welcome to JeevaSetu</h2>
          <p className="login-intro">
            {selectedRole
              ? `Sign in to your ${roleLabels[selectedRole]} account. Your verified profile determines your access.`
              : "Sign in to your account or create a donor account."}
          </p>
          <LoginForm selectedRole={selectedRole} />
          <div className="login-divider"><span>Secure access</span></div>
          <p className="login-disclaimer">Your verified Firebase account and assigned JeevaSetu role determine which records and actions are available.</p>
        </div>
        <span className="login-copyright">ATME College of Engineering · Mini-project</span>
      </section>
    </main>
  );
}
