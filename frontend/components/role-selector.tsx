"use client";

import { useRouter } from "next/navigation";
import type { UserRole } from "@/types";

const roleOptions: { value: UserRole; label: string }[] = [
  { value: "donor", label: "Donor" },
  { value: "inspector", label: "Inspector" },
  { value: "ngo", label: "NGO partner" },
  { value: "recovery", label: "Recovery partner" },
  { value: "admin", label: "Administrator" },
];

export function RoleSelector({ role }: { role: UserRole }) {
  const router = useRouter();
  return (
    <label className="role-picker">
      <span className="visually-hidden">Switch demo role</span>
      <select
        value={role}
        onChange={(event) =>
          router.push(`/dashboard/${event.target.value as UserRole}`)
        }
      >
        {roleOptions.map((option) => (
          <option value={option.value} key={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export { roleOptions };
