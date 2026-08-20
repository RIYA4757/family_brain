"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

type Invitation = {
  id: string;
  email: string;
  role: "MEMBER" | "CHILD";
  expiresAt: string;
  family: {
    id: string;
    name: string;
  };
};

export default function InvitationPage() {
  const params = useParams();
  const router = useRouter();

  const token = params.token as string;

  const [invitation, setInvitation] =
    useState<Invitation | null>(null);

  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadInvitation();
  }, [token]);

  async function loadInvitation() {
    try {
      const result = await apiFetch<{
        invitation: Invitation;
      }>(`/invitations/${token}`);

      setInvitation(result.invitation);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "This invitation is no longer valid.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function acceptInvitation() {
    setAccepting(true);
    setError("");

    try {
      const sessionResult =
        await authClient.getSession();

      if (!sessionResult.data?.user) {
        router.push(
          `/login?returnTo=/invitations/${token}`,
        );
        return;
      }

    const result = await apiFetch(
        `/invitations/${token}/accept`,
        {
          method: "POST",
        },
      );
    console.log("Invitation accepted:", result);
      router.push("/");
      
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to accept invitation.",
      );
    } finally {
      setAccepting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p>Loading invitation...</p>
      </main>
    );
  }

  if (error || !invitation) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold">
            Invitation unavailable
          </h1>

          <p className="mt-3 text-sm text-gray-600">
            {error ||
              "This invitation is no longer available."}
          </p>

          <button
            onClick={() => router.push("/login")}
            className="mt-6 w-full rounded-lg bg-black px-4 py-3 text-white"
          >
            Go to sign in
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md rounded-xl border bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">
          You&apos;re invited
        </h1>

        <p className="mt-3 text-gray-600">
          You have been invited to join:
        </p>

        <div className="mt-4 rounded-lg border bg-gray-50 p-4">
          <p className="text-lg font-semibold">
            {invitation.family.name}
          </p>

          <p className="mt-1 text-sm text-gray-600">
            Role: {invitation.role}
          </p>

          <p className="mt-1 text-sm text-gray-600">
            Invitation email: {invitation.email}
          </p>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          onClick={acceptInvitation}
          disabled={accepting}
          className="mt-6 w-full rounded-lg bg-black px-4 py-3 text-white disabled:opacity-50"
        >
          {accepting
            ? "Accepting..."
            : "Accept invitation"}
        </button>

        <p className="mt-4 text-center text-xs text-gray-500">
          You must sign in using the email address this
          invitation was sent to.
        </p>
      </div>
    </main>
  );
}