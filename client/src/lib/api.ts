export const API_URL = "http://localhost:4000/api";

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

export const api = {
  getFamilies() {
    return apiFetch<{
      families: Array<{
        id: string;
        name: string;
      }>;
    }>("/families");
  },

  createFamily(name: string) {
    return apiFetch<{
      family: {
        id: string;
        name: string;
      };
    }>("/families", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
  },

  getNotebooks(familyId: string) {
    return apiFetch<{
      notebooks: Array<{
        id: string;
        title: string;
        description: string | null;
      }>;
    }>(`/families/${familyId}/notebooks`);
  },

  createNotebook(
    familyId: string,
    title: string,
    description?: string,
  ) {
    return apiFetch<{
      notebook: {
        id: string;
        title: string;
        description: string | null;
      };
    }>(`/families/${familyId}/notebooks`, {
      method: "POST",
      body: JSON.stringify({
        title,
        description,
      }),
    });
  },

  getSources(
    familyId: string,
    notebookId: string,
  ) {
    return apiFetch<{
      sources: Array<{
        id: string;
        title: string;
        type: string;
        status: string;
        originalName: string | null;
      }>;
    }>(
      `/families/${familyId}/notebooks/${notebookId}/sources`,
    );
  },

  chat(
    familyId: string,
    notebookId: string,
    question: string,
    conversationContext: string[] = [],
  ) {
    return apiFetch<{
      answer: string;
      sources?: unknown[];
    }>(
      `/families/${familyId}/notebooks/${notebookId}/chat`,
      {
        method: "POST",
        body: JSON.stringify({
          question,
          conversationContext,
        }),
      },
    );
  },
};