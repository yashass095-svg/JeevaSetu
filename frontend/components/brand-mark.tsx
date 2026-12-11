import { JeevaSetuLogo } from "@/components/jeeva-setu-logo";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <JeevaSetuLogo
      variant={compact ? "compact" : "horizontal"}
      className="legacy-brand-mark"
    />
  );
}
