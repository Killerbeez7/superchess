"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/fields";
import type { AuthResponse } from "@/features/auth/api/auth";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { friendlyError } from "@/lib/friendlyError";

type RegisterFormProps = {
  onSuccess?: (session: AuthResponse) => void;
};

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const { registerUser } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setError(null);
      setIsSubmitting(true);
      const session = await registerUser({ displayName, email, password });
      onSuccess?.(session);
    } catch (err) {
      setError(friendlyError(err, "We couldn’t create your account. Try again in a moment."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <TextField
        label="Display name"
        hint="Shown to your opponents."
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        autoComplete="nickname"
        maxLength={80}
        required
      />
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        required
      />
      <TextField
        label="Password"
        type="password"
        hint="At least 6 characters."
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="new-password"
        minLength={6}
        required
      />

      {error ? (
        <p role="alert" className="rounded-control bg-danger-soft px-3.5 py-2.5 text-small">
          {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" disabled={isSubmitting} className="mt-1">
        {isSubmitting ? "Creating account" : "Create account"}
      </Button>
    </form>
  );
}
