"use client";

import { FormEvent, Suspense , useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useSearchParams } from "next/navigation";

type Mode = "signin" | "signup";

function LoginPageContent() {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const [mode, setMode] = useState<Mode>("signin");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [accountType, setAccountType] = useState("ADULT");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function switchMode() {
    setMode((current) =>
      current === "signin" ? "signup" : "signin",
    );
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (mode === "signup") {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }

      if (!firstName.trim() || !lastName.trim()) {
        setError("First name and last name are required.");
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === "signin") {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
        });

        if (result.error) {
          setError(
            result.error.message || "Sign in failed.",
          );
          return;
        }
      } else {
      const result = await authClient.signUp.email({
        email: email.trim(),
        password,
        name: `${firstName.trim()} ${lastName.trim()}`,
        ...( {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          phoneNumber: phoneNumber.trim() || undefined,
          dateOfBirth: dateOfBirth
            ? new Date(dateOfBirth)
            : undefined,
          accountType,
        } as any),
      });

        if (result.error) {
          setError(
            result.error.message || "Account creation failed.",
          );
          return;
        }
      }

     window.location.href = returnTo || "/";
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight">
            Family Brain
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            {mode === "signin"
              ? "Sign in to access your family knowledge base."
              : "Create your Family Brain account."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          {mode === "signup" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    First name
                  </label>

                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) =>
                      setFirstName(e.target.value)
                    }
                    placeholder="First name"
                    required
                    className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium">
                    Last name
                  </label>

                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) =>
                      setLastName(e.target.value)
                    }
                    placeholder="Last name"
                    required
                    className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Account type
                </label>

                <select
                  value={accountType}
                  onChange={(e) =>
                    setAccountType(e.target.value)
                  }
                  className="w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none focus:border-black"
                >
                  <option value="ADULT">Adult</option>
                  <option value="CHILD">Child</option>
                </select>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Email
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-black"
            />
          </div>

          {mode === "signup" && (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Phone number
                </label>

                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) =>
                    setPhoneNumber(e.target.value)
                  }
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-black"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Date of birth
                </label>

                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) =>
                    setDateOfBirth(e.target.value)
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-black"
                />
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) =>
                setPassword(e.target.value)
              }
              placeholder="Minimum 8 characters"
              required
              minLength={8}
              className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-black"
            />
          </div>

          {mode === "signup" && (
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Confirm password
              </label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                placeholder="Re-enter your password"
                required
                minLength={8}
                className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-black"
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-600">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-black px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "signin"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <div className="mt-6 border-t pt-5 text-center">
          <button
            type="button"
            onClick={switchMode}
            className="text-sm text-gray-600 hover:text-black hover:underline"
          >
            {mode === "signin"
              ? "Don't have an account? Create one"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </main>
  );
}
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}