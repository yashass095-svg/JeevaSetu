import Link from "next/link";
import { JeevaSetuLogo } from "@/components/jeeva-setu-logo";

export default function NotFound() {
  return (
    <main className="not-found-page">
      <Link href="/" aria-label="JeevaSetu home">
        <JeevaSetuLogo variant="horizontal" />
      </Link>
      <span className="eyebrow"><span className="eyebrow-line" /> PAGE NOT FOUND</span>
      <h1>This path needs a <em>new bridge.</em></h1>
      <p>The page may have moved, or it may not be part of this pilot.</p>
      <Link href="/" className="button button-primary">Return to JeevaSetu <span aria-hidden="true">→</span></Link>
    </main>
  );
}
