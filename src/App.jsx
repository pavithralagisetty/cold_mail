import { useState } from "react";
import EmailForm from "./components/EmailForm";
import EmailPreview from "./components/EmailPreview";
import { generateEmail } from "./lib/gemini";

export default function App() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  async function handleGenerate({ email, company, role, companyDesc }) {
    setLoading(true);
    setError(null);
    try {
      const body = await generateEmail(company, role, companyDesc);
      setResult({ email, company, body });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="mx-auto max-w-2xl px-4 py-12">
        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Cold Reach
          </h1>
          <p className="mt-2 text-gray-400">
            Generate personalized internship outreach emails in seconds
          </p>
        </div>

        {/* Form */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
          <EmailForm onGenerate={handleGenerate} loading={loading} />
        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-lg border border-red-800/50 bg-red-900/20 px-4 py-3 text-sm text-red-300">
            <p className="font-medium">Error generating email</p>
            <p className="mt-1 text-red-400">{error}</p>
            <button
              onClick={() => setError(null)}
              className="mt-2 text-xs text-red-300 underline hover:text-red-200 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Preview */}
        {result && (
          <div className="mt-8 rounded-xl border border-gray-800 bg-gray-900/50 p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">
              Email Preview
            </h2>
            <EmailPreview
              recipientEmail={result.email}
              companyName={result.company}
              generatedBody={result.body}
            />
          </div>
        )}
      </div>
    </div>
  );
}
