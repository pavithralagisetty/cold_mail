import { useState, useEffect } from "react";

const SIGN_OFF = `Best,
Naga Pavithra
MS Data Science, Northeastern University
https://www.linkedin.com/in/naga-pavithra-lagisetty-614794211/`;

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function copyToClipboard(text, setLabel) {
  navigator.clipboard.writeText(text).then(() => {
    setLabel("Copied!");
    setTimeout(() => setLabel(null), 1500);
  });
}

function guessNameFromEmail(email) {
  const local = email.split("@")[0];
  const generic = ["info", "hr", "careers", "hello", "contact", "hiring", "jobs", "team", "admin", "support", "recruit", "recruiting", "talent"];
  if (generic.includes(local.toLowerCase())) return null;
  const parts = local.split(/[._-]+/).filter(Boolean);
  if (parts.length === 0) return null;
  return parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join(" ");
}

export default function EmailPreview({ recipientEmail, companyName, generatedBody }) {
  const defaultSubject = `Looking for Summer Internship 2026 at ${companyName}`;
  const guessedName = guessNameFromEmail(recipientEmail);
  const greeting = guessedName ? `Hi ${guessedName},` : `Hi ${companyName} Team,`;
  const fullBody = `${greeting}\n\n${generatedBody}\n\n${SIGN_OFF}`;

  const [email, setEmail] = useState(recipientEmail);
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState(fullBody);
  const [copiedSubject, setCopiedSubject] = useState(null);
  const [copiedBody, setCopiedBody] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState(null); // { type: 'success' | 'error', message: string }

  useEffect(() => {
    setEmail(recipientEmail);
    setBody(fullBody);
    setSubject(defaultSubject);
    setSendStatus(null);
  }, [generatedBody, companyName, recipientEmail]);

  const bodyWordCount = countWords(body);

  async function handleSend() {
    setSending(true);
    setSendStatus(null);

    const formData = new FormData();
    formData.append("to", email);
    formData.append("subject", subject);
    formData.append("body", body);

    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to send email");
      }

      setSendStatus({ type: "success", message: `Email sent successfully to ${email}` });
    } catch (err) {
      setSendStatus({ type: "error", message: err.message });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Recipient Email */}
      <div>
        <label className="text-sm font-medium text-gray-400 mb-1.5 block">Recipient Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2.5 text-gray-100 font-mono text-sm outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
        />
      </div>

      {/* Subject */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-gray-400">Subject</label>
          <button
            onClick={() => copyToClipboard(subject, setCopiedSubject)}
            className="text-xs text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
          >
            {copiedSubject || "Copy Subject"}
          </button>
        </div>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2.5 text-gray-100 font-mono text-sm outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
        />
      </div>

      {/* Body */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-sm font-medium text-gray-400">
            Body
            <span
              className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                bodyWordCount > 80
                  ? "bg-red-900/50 text-red-300"
                  : "bg-gray-700 text-gray-300"
              }`}
            >
              {bodyWordCount} words
            </span>
          </label>
          <button
            onClick={() => copyToClipboard(body, setCopiedBody)}
            className="text-xs text-purple-400 hover:text-purple-300 transition-colors cursor-pointer"
          >
            {copiedBody || "Copy Body"}
          </button>
        </div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={14}
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-3 text-gray-100 font-mono text-sm leading-relaxed outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors resize-y"
        />
      </div>

      {/* Resume info */}
      <div className="rounded-lg border border-gray-700 bg-gray-800/30 px-4 py-2.5 text-sm text-gray-400">
        Resume auto-attached: NagaPavithraLagisetty.pdf
      </div>

      {/* Send status */}
      {sendStatus && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            sendStatus.type === "success"
              ? "border-green-800/50 bg-green-900/20 text-green-300"
              : "border-red-800/50 bg-red-900/20 text-red-300"
          }`}
        >
          {sendStatus.message}
        </div>
      )}

      {/* Send button */}
      <button
        onClick={handleSend}
        disabled={sending}
        className="w-full rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        {sending ? (
          <span className="inline-flex items-center gap-2">
            <svg
              className="h-4 w-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            Sending...
          </span>
        ) : (
          "Send Email"
        )}
      </button>
    </div>
  );
}
