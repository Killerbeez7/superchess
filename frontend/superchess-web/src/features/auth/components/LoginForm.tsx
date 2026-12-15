"use client";

import { useState, type SubmitEvent } from "react";

import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/fields";
import type { AuthResponse } from "@/features/auth/api/auth";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { friendlyError } from "@/lib/friendlyError";

type LoginFormProps = {
  onSuccess?: (session: AuthResponse) => void;
};

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { loginUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setError(null);
      setIsSubmitting(true);
      const session = await loginUser({ email, password });
      onSuccess?.(session);
    } catch (err) {
      setError(friendlyError(err, "That email and password don’t match. Check them and try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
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
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="current-password"
        required
      />

      {error ? (
        <p role="alert" className="rounded-control bg-danger-soft px-3.5 py-2.5 text-small">
          {error}
        </p>
      ) : null}

      <Button type="submit" variant="primary" disabled={isSubmitting} className="mt-1">
        {isSubmitting ? "Signing in" : "Sign in"}
      </Button>
    </form>
  );
}
