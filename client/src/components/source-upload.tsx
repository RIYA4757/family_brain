"use client";

import { ChangeEvent, useState } from "react";
import { apiFetch } from "@/lib/api";

interface SourceUploadProps {
  familyId: string;
  notebookId: string;
  onUploaded?: () => void;
}

interface CreateSourceResponse {
  source: {
    id: string;
  };
}

interface SignatureResponse {
  upload: {
    apiKey: string;
    cloudName: string;
    folder: string;
    publicId: string;
    signature: string;
    timestamp: number;
  };
}

interface CompleteUploadResponse {
  source: {
    id: string;
    status: string;
  };
}

export default function SourceUpload({
  familyId,
  notebookId,
  onUploaded,
}: SourceUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [visibility, setVisibility] =
  useState<"PRIVATE" | "SHARED">("PRIVATE");

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    setFile(event.target.files?.[0] ?? null);
    setMessage("");
    setError("");
  }

async function handleUpload() {
  if (!file) {
    setError("Please select a PDF first.");
    return;
  }

  if (file.type !== "application/pdf") {
    setError("Only PDF files are supported right now.");
    return;
  }

  setUploading(true);
  setError("");
  setMessage("");

  try {
    // 1. Create Source record
    const createData = await apiFetch<{
      source: {
        id: string;
      };
    }>(
      `/families/${familyId}/notebooks/${notebookId}/sources`,
      {
        method: "POST",
        body: JSON.stringify({
          title: file.name.replace(/\.pdf$/i, ""),
          type: "PDF",
          visibility,
          originalName: file.name,
          mimeType: file.type,
          fileSize: file.size,
        }),
      },
    );

    const sourceId = createData.source.id;

    // 2. Get Cloudinary upload signature
    const signatureData = await apiFetch<{
      upload: {
        apiKey: string;
        cloudName: string;
        timestamp: number;
        signature: string;
        folder: string;
        publicId: string;
      };
    }>(
      `/families/${familyId}/notebooks/${notebookId}/sources/upload-signature`,
      {
        method: "POST",
        body: JSON.stringify({
          sourceId,
          resourceType: "raw",
        }),
      },
    );

    const upload = signatureData.upload;

    // 3. Upload directly to Cloudinary
    const cloudinaryForm = new FormData();

    cloudinaryForm.append("file", file);
    cloudinaryForm.append("api_key", upload.apiKey);
    cloudinaryForm.append("timestamp", String(upload.timestamp));
    cloudinaryForm.append("signature", upload.signature);
    cloudinaryForm.append("folder", upload.folder);
    cloudinaryForm.append("public_id", upload.publicId);

    const cloudinaryResponse = await fetch(
      `https://api.cloudinary.com/v1_1/${upload.cloudName}/raw/upload`,
      {
        method: "POST",
        body: cloudinaryForm,
      },
    );

    const cloudinaryData = await cloudinaryResponse.json();

    if (!cloudinaryResponse.ok) {
      throw new Error(
        cloudinaryData.error?.message ||
          "Cloudinary upload failed.",
      );
    }

    // 4. Tell backend upload is complete
    await apiFetch(
      `/families/${familyId}/notebooks/${notebookId}/sources/${sourceId}/upload-complete`,
      {
        method: "POST",
        body: JSON.stringify({
          publicId: cloudinaryData.public_id,
          secureUrl: cloudinaryData.secure_url,
          resourceType: cloudinaryData.resource_type,
          bytes: cloudinaryData.bytes,
        }),
      },
    );

    setMessage(
      "PDF uploaded successfully. Processing has started.",
    );

    setFile(null);
    onUploaded?.();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Upload failed.",
    );
  } finally {
    setUploading(false);
  }
}

return (
  <div className="rounded-xl border bg-white p-5">
    <h2 className="text-lg font-semibold">
      Add a document
    </h2>

    <p className="mt-1 text-sm text-gray-500">
      Upload a PDF to this notebook.
    </p>

    <div className="mt-4 flex items-center gap-3">
      <label
        htmlFor="pdf-upload"
        className="cursor-pointer rounded-lg bg-black px-4 py-2 text-sm text-white hover:bg-gray-800"
      >
        Choose PDF
      </label>

      <input
        id="pdf-upload"
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />

    <div className="mt-4">
      <p className="text-sm font-medium text-gray-700">
        Who can access this document?
      </p>
        <div className="mt-2 space-y-2">
          <label className="flex cursor-pointer items-start gap-2">
            <input
              type="radio"
              name="source-visibility"
              value="PRIVATE"
              checked={visibility === "PRIVATE"}
              onChange={() => setVisibility("PRIVATE")}
              disabled={uploading}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium">
                Only me
              </span>
              <span className="block text-xs text-gray-500">
                Only you can access this document.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-2">
            <input
              type="radio"
              name="source-visibility"
              value="SHARED"
              checked={visibility === "SHARED"}
              onChange={() => setVisibility("SHARED")}
              disabled={uploading}
              className="mt-1"
            />
            <span>
              <span className="block text-sm font-medium">
                My family
              </span>
              <span className="block text-xs text-gray-500">
                Family members can ask questions about this document.
              </span>
            </span>
          </label>
        </div>
      </div>
      <button
        type="button"
        onClick={handleUpload}
        disabled={!file || uploading}
        className="rounded-lg bg-black px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {uploading ? "Uploading..." : "Upload PDF"}
      </button>
    </div>

    {file && (
      <p className="mt-2 text-sm text-gray-600">
        Selected: {file.name}
      </p>
    )}

    {message && (
      <p className="mt-3 text-sm text-green-600">
        {message}
      </p>
    )}

    {error && (
      <p className="mt-3 text-sm text-red-600">
        {error}
      </p>
    )}
  </div>
);
}