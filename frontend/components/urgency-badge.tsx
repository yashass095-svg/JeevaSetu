"use client";

import { useEffect, useState } from "react";
import {
  formatTimeRemaining,
  getPickupUrgency,
} from "@/lib/ngo-matching";

type Urgency = "Low" | "Medium" | "High" | "Past deadline" | "Unavailable";

export function TimeRemaining({ deadline }: { deadline: string }) {
  const [remaining, setRemaining] = useState("—");

  useEffect(() => {
    const updateRemaining = () => setRemaining(formatTimeRemaining(deadline));
    updateRemaining();
    const interval = window.setInterval(updateRemaining, 60_000);
    return () => window.clearInterval(interval);
  }, [deadline]);

  return <>{remaining}</>;
}

export function UrgencyBadge({ deadline }: { deadline: string }) {
  const [urgency, setUrgency] = useState<Urgency | null>(null);

  useEffect(() => {
    const updateUrgency = () => setUrgency(getPickupUrgency(deadline));
    updateUrgency();
    const interval = window.setInterval(updateUrgency, 60_000);
    return () => window.clearInterval(interval);
  }, [deadline]);

  if (!urgency) {
    return <span className="urgency-badge urgency-pending">Priority</span>;
  }

  return (
    <span className={`urgency-badge urgency-${urgency.toLowerCase().replace(" ", "-")}`}>
      {urgency}
    </span>
  );
}
