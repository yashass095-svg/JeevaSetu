import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { DonationForm } from "@/components/donation-form";

export default function AddDonationPage() {
  return (
    <AppShell role="donor">
      <div className="page-heading">
        <div>
          <Link className="back-link" href="/dashboard/donor">← Donor dashboard</Link>
          <span className="eyebrow"><span className="eyebrow-line" /> NEW LISTING</span>
          <h1>Add a food donation</h1>
          <p>Share the details so an authorized inspector can review your listing.</p>
        </div>
      </div>
      <section className="form-panel">
        <DonationForm />
      </section>
    </AppShell>
  );
}
