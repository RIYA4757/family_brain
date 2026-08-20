"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import SourceUpload from "@/components/source-upload";

type Family = {
  id: string;
  name: string;
};

type FamilyMember = {
  id: string;
  userId: string;
  name: string | null;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER" | "CHILD";
  status: "INVITED" | "ACTIVE" | "REMOVED";
  createdAt: string;
};

type Notebook = {
  id: string;
  title: string;
  description: string | null;
};

type Source = {
  id: string;
  title: string;
  type: string;
  status: string;
  originalName: string | null;
};

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [selectedNotebook, setSelectedNotebook] =
    useState<Notebook | null>(null);

  const [sources, setSources] = useState<Source[]>([]);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"MEMBER" | "CHILD">("MEMBER");
  const [invitationLink, setInvitationLink] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);

  useEffect(() => {
    loadFamily();
  }, []);

  useEffect(() => {
    if (family && selectedNotebook) {
      loadSources(family.id, selectedNotebook.id);
    } else {
      setSources([]);
    }
  }, [family, selectedNotebook]);

  async function loadFamily() {
    try {
      const result = await api.getFamilies();

      if (result.families.length > 0) {
        const currentFamily = result.families[0];
        setFamily(currentFamily);
        const memberResult =
          await api.getFamilyMembers(currentFamily.id);
      setMembers(memberResult.members);
        const notebookResult =
          await api.getNotebooks(currentFamily.id);

        setNotebooks(notebookResult.notebooks);

        if (notebookResult.notebooks.length > 0) {
          setSelectedNotebook(notebookResult.notebooks[0]);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load Family Brain",
      );
    }
  }

  async function loadSources(
    familyId: string,
    notebookId: string,
  ) {
    try {
      const result = await api.getSources(
        familyId,
        notebookId,
      );

      setSources(result.sources);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load documents",
      );
    }
  }

  async function createFamily() {
    const name = window.prompt("Family name");

    if (!name?.trim()) return;

    try {
      const result = await api.createFamily(name.trim());

      setFamily(result.family);
      setNotebooks([]);
      setSelectedNotebook(null);
      setSources([]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create family",
      );
    }
  }

  async function createNotebook() {
    if (!family) return;

    const title = window.prompt("Notebook name");

    if (!title?.trim()) return;

    try {
      const result = await api.createNotebook(
        family.id,
        title.trim(),
      );

      setNotebooks((current) => [
        result.notebook,
        ...current,
      ]);

      setSelectedNotebook(result.notebook);
      setSources([]);
      setMessages([]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create notebook",
      );
    }
  }

  async function askQuestion() {
    if (
      !question.trim() ||
      !family ||
      !selectedNotebook ||
      loading
    ) {
      return;
    }

    const userQuestion = question.trim();

    setQuestion("");
    setError("");

    setMessages((current) => [
      ...current,
      {
        role: "user",
        content: userQuestion,
      },
    ]);

    setLoading(true);

    try {
      const context = messages.map(
        (message) =>
          `${message.role === "user" ? "User" : "Assistant"}: ${message.content}`,
      );

      const result = await api.chat(
        family.id,
        selectedNotebook.id,
        userQuestion,
        context,
      );

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: result.answer,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to get answer",
      );
    } finally {
      setLoading(false);
    }
  }
  async function inviteMember() {
    if (!family || !inviteEmail.trim() || inviteLoading) {
      return;
    }

    setInviteLoading(true);
    setError("");
    setInvitationLink("");

    try {
      const result = await api.createInvitation(
        family.id,
        inviteEmail.trim(),
        inviteRole,
      );

      const link = `${window.location.origin}/invitations/${result.invitationToken}`;

      setInvitationLink(link);
      setInviteEmail("");
      const memberResult = await api.getFamilyMembers(family.id);
      setMembers(memberResult.members);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create invitation",
      );
    } finally {
      setInviteLoading(false);
    }
  }


  async function signOut() {
    await authClient.signOut();
    window.location.href = "/login";
  }

  function handleNotebookSelect(notebook: Notebook) {
    setSelectedNotebook(notebook);
    setMessages([]);
    setError("");
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">
        {/* SIDEBAR */}
        <aside className="flex w-64 flex-col border-r bg-white">
          {/* Brand */}
          <div className="border-b px-5 py-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-lg font-semibold tracking-tight">
                  Family Brain
                </h1>

                <p className="mt-1 text-xs text-slate-500">
                  Your family knowledge space
                </p>
              </div>

              <button
                onClick={signOut}
                className="text-xs text-slate-500 transition hover:text-slate-900"
              >
                Sign out
              </button>
            </div>
          </div>

                    {/* Family */}
          <div className="px-4 py-5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Family
              </p>

              {!family && (
                <button
                  onClick={createFamily}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  title="Create family"
                >
                  +
                </button>
              )}
            </div>

            {family ? (
              <>
                <div className="mt-2 rounded-lg bg-gray-100 p-3 text-center text-sm font-medium">
                  <p className="truncate">
                    {family.name}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShowInviteForm((current) => !current);
                    setInvitationLink("");
                    setError("");
                  }}
                  className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  {showInviteForm
                    ? "Cancel invitation"
                    : "+ Invite family member"}
                </button>

                {showInviteForm && (
                  <div className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-white p-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Email
                      </label>

                      <input
                        type="email"
                        value={inviteEmail}
                        onChange={(event) =>
                          setInviteEmail(event.target.value)
                        }
                        placeholder="member@example.com"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Role
                      </label>

                      <select
                        value={inviteRole}
                        onChange={(event) =>
                          setInviteRole(
                            event.target.value as "MEMBER" | "CHILD",
                          )
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none"
                      >
                        <option value="MEMBER">Member</option>
                        <option value="CHILD">Child</option>
                      </select>
                    </div>

                    <button
                      onClick={inviteMember}
                      disabled={
                        !inviteEmail.trim() || inviteLoading
                      }
                      className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {inviteLoading
                        ? "Creating invitation..."
                        : "Create invitation"}
                    </button>

                    {invitationLink && (
                      <div className="rounded-lg bg-emerald-50 p-3">
                        <p className="text-xs font-medium text-emerald-800">
                          Invitation created
                        </p>

                        <p className="mt-1 break-all text-[11px] text-emerald-700">
                          {invitationLink}
                        </p>

                        <button
                          onClick={() =>
                            navigator.clipboard.writeText(
                              invitationLink,
                            )
                          }
                          className="mt-2 text-xs font-medium text-emerald-800 hover:underline"
                        >
                          Copy invitation link
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <button
                onClick={createFamily}
                className="w-full rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-500 transition hover:border-slate-400 hover:text-slate-900"
              >
                Create your family
              </button>
            )}
          </div>
                {/* Family Members */}
        <div className="px-4 pb-5">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Family members
            </p>

            <span className="text-[11px] text-slate-400">
              {members.length}
            </span>
          </div>

          <div className="space-y-2">
            {members.length === 0 ? (
              <p className="text-xs text-slate-400">
                No family members yet.
              </p>
            ) : (
              members.map((member) => (
                <div
                  key={member.id}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-slate-700">
                      {member.name || member.email}
                    </p>

                    <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {member.role}
                    </span>
                  </div>

                  <p className="mt-0.5 truncate text-[11px] text-slate-400">
                    {member.email}
                  </p>

                  <p className="mt-1 text-[10px] text-slate-400">
                    {member.status}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
          {/* Notebooks */}
          <div className="px-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Notebooks
              </p>

              {family && (
                <button
                  onClick={createNotebook}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  title="Create notebook"
                >
                  +
                </button>
              )}
            </div>

            <div className="space-y-1">
              {notebooks.map((notebook) => (
                <button
                  key={notebook.id}
                  onClick={() =>
                    handleNotebookSelect(notebook)
                  }
                  className={`w-full rounded-lg px-3 py-2.5 text-center text-sm transition ${
                    selectedNotebook?.id === notebook.id
                      ? "bg-slate-900 font-medium text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >

                  {notebook.title}
                </button>
              ))}

              {family && notebooks.length === 0 && (
                <button
                  onClick={createNotebook}
                  className="w-full rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-500 transition hover:border-slate-400 hover:text-slate-900"
                >
                  + Create notebook
                </button>
              )}
            </div>
          </div>

          {/* Sidebar bottom */}
          <div className="mt-auto border-t px-4 py-4">
            <p className="text-xs text-slate-400">
              Private family knowledge
            </p>
          </div>
        </aside>

        {/* MAIN */}
        <section className="flex min-w-0 flex-1 flex-col">
          {/* HEADER */}
          <header className="border-b bg-white px-8 py-5">
            <div className="mx-auto max-w-5xl">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Notebook
              </p>

              <h2 className="mt-1 text-xl font-semibold tracking-tight">
                {selectedNotebook?.title ||
                  "Welcome to Family Brain"}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {selectedNotebook?.description ||
                  "Store family documents and ask questions about them."}
              </p>
            </div>
          </header>

          {/* CONTENT */}
          <div className="flex-1 overflow-y-auto">
            {!selectedNotebook ? (
              <div className="flex min-h-[70vh] items-center justify-center px-6">
                <div className="max-w-md text-center">
                  <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-lg text-white">
                    F
                  </div>

                  <h3 className="text-xl font-semibold">
                    Get started
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    Create a family and a notebook to start
                    building your private family knowledge base.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-5xl space-y-8 px-8 py-8">
                {/* DOCUMENTS */}
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold">
                        Documents
                      </h3>

                      <p className="mt-1 text-sm text-slate-500">
                        Documents stored in this notebook.
                      </p>
                    </div>
                  </div>

                  {/* Upload */}
                  {family && (
                    <SourceUpload
                      familyId={family.id}
                      notebookId={selectedNotebook.id}
                      onUploaded={() => {
                        loadSources(
                          family.id,
                          selectedNotebook.id,
                        );
                      }}
                    />
                  )}

                  {/* Source list */}
                  <div className="mt-4 space-y-2">
                    {sources.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center">
                        <p className="text-sm font-medium text-slate-600">
                          No documents yet
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Upload a PDF to start building your
                          family knowledge base.
                        </p>
                      </div>
                    ) : (
                      sources.map((source) => (
                        <div
                          key={source.id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm">
                              PDF
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium">
                                {source.originalName ||
                                  source.title}
                              </p>

                              <p className="mt-0.5 text-xs text-slate-400">
                                {source.type}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`ml-4 shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                              source.status === "PROCESSING"
                                ? "bg-amber-50 text-amber-700"
                                : source.status === "READY"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {source.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                {/* CHAT */}
                <section>
                  <div className="mb-4">
                    <h3 className="text-base font-semibold">
                      Ask your Family Brain
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Ask questions about the documents in this
                      notebook.
                    </p>
                  </div>

                  <div className="min-h-[320px] rounded-2xl border border-slate-200 bg-white shadow-sm">
                    {messages.length === 0 ? (
                      <div className="flex min-h-[320px] items-center justify-center px-6">
                        <div className="max-w-md text-center">
                          <h4 className="text-lg font-semibold">
                            What would you like to know?
                          </h4>

                          <p className="mt-2 text-sm leading-6 text-slate-500">
                            Ask about your uploaded family
                            documents and the RAG system will
                            find relevant information.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 p-6">
                        {messages.map((message, index) => (
                          <div
                            key={index}
                            className={
                              message.role === "user"
                                ? "ml-auto max-w-2xl rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white"
                                : "max-w-2xl rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-800"
                            }
                          >
                            {message.content}
                          </div>
                        ))}

                        {loading && (
                          <div className="max-w-2xl rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
                            Thinking...
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* ERROR */}
          {error && (
            <div className="border-t bg-white px-8 py-2">
              <p className="mx-auto max-w-5xl text-sm text-red-600">
                {error}
              </p>
            </div>
          )}

          {/* CHAT INPUT */}
          <div className="border-t bg-white px-8 py-4">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                askQuestion();
              }}
              className="mx-auto flex max-w-5xl gap-3"
            >
              <input
                value={question}
                onChange={(event) =>
                  setQuestion(event.target.value)
                }
                disabled={!selectedNotebook || loading}
                placeholder={
                  selectedNotebook
                    ? "Ask a question about your family documents..."
                    : "Select a notebook first"
                }
                className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
              />

              <button
                type="submit"
                disabled={
                  !selectedNotebook ||
                  !question.trim() ||
                  loading
                }
                className="rounded-xl bg-slate-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? "..." : "Ask"}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}