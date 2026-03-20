import { useState } from "react";

export default function EmailForm({ onGenerate, loading }) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [companyDesc, setCompanyDesc] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    onGenerate({ email, company, role, companyDesc });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">
          Recipient Email *
        </label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="hiring@startup.com"
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2.5 text-gray-100 placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">
          Company Name *
        </label>
        <input
          type="text"
          required
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="Acme AI"
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2.5 text-gray-100 placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">
          Role{" "}
          <span className="text-gray-600">(optional)</span>
        </label>
        <input
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="ML Engineer Intern"
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2.5 text-gray-100 placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-400 mb-1.5">
          Company Description{" "}
          <span className="text-gray-600">(optional)</span>
        </label>
        <textarea
          value={companyDesc}
          onChange={(e) => setCompanyDesc(e.target.value)}
          placeholder="e.g. AI startup building autonomous agents for customer support"
          rows={3}
          className="w-full rounded-lg border border-gray-700 bg-gray-800/50 px-4 py-2.5 text-gray-100 placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-colors resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-purple-600 px-4 py-3 font-semibold text-white hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        {loading ? (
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
            Generating...
          </span>
        ) : (
          "Generate Email"
        )}
      </button>
    </form>
  );
}
