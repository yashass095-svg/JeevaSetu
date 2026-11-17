"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { roleOptions } from "@/components/role-selector";
import type { UserRole } from "@/types";

export function LoginForm() {
  const [role, setRole] = useState<UserRole>("donor");
  const router = useRouter();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(`/dashboard/${role}`);
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <label>
        Email address
        <input
          type="email"
          name="email"
          placeholder="you@atme.edu.in"
          autoComplete="email"
          required
        />
      </label>
      <label>
        Choose a demo role
        <select
          value={role}
          onChange={(event) => setRole(event.target.value as UserRole)}
        >
          {roleOptions.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <p className="form-note">
        Week 1 demo only — selecting a role does not create or verify an account.
      </p>
      <button className="button button-primary button-full" type="submit">
        Continue to demo <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
