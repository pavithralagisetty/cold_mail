# CLAUDE.md — Internship Email Generator

## Project Overview
A client-side React webapp. User enters recipient email, company name, and optional role. App calls **Gemini API** to generate a personalized cold outreach email (subject + body). User reviews, edits if needed, then clicks **Send** — which opens their default email client (Gmail/Outlook) via `mailto:` with subject and body pre-filled. User manually attaches resume and hits send. No backend, no scheduler, no SMTP.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Frontend | React (Vite) + TailwindCSS |
| AI | Google Gemini 1.5 Flash (REST API, called from browser) |
| Email Send | `mailto:` deep link — opens default email client pre-filled |
| Resume | User attaches manually in their email client |
| Storage | None — fully stateless |

---

## File Structure

```
project/
├── src/
│   ├── App.jsx
│   ├── components/
│   │   ├── EmailForm.jsx        # Input form
│   │   └── EmailPreview.jsx     # Generated email preview + Send button
│   ├── lib/
│   │   └── gemini.js            # Gemini API call
│   └── main.jsx
├── .env                         # VITE_GEMINI_API_KEY
├── package.json
└── README.md
```

---

## Core Features

### 1. Input Form
Fields:
- `recipient_email` (required)
- `company_name` (required)
- `role` (optional)
- No resume upload needed — user attaches it themselves in email client

On "Generate Email" click → call Gemini → show preview

### 2. Email Generation (Gemini API — gemini.js)

Call `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=VITE_GEMINI_API_KEY`

Prompt:
```
You are writing a cold outreach internship email. Keep it STRICTLY UNDER 80 WORDS. Be concise, confident, startup-friendly.

RULES:
- Start with exactly: "I read about [company_name] and feel I can add great value"
- Express strong interest in the company/startup
- Mention availability: April 28 – September 1
- Include: Master's in Data Science at Northeastern University, 2× AI hackathon winner ($2000+ in winnings)
- Briefly mention skills: ML, AI, Data Science
- If role is provided, customize to that role using relevant experience
- End with: "I've attached my resume — excited to connect."
- Tone: direct, energetic, not sycophantic
- Output ONLY the email body. No subject. No greeting. No sign-off.
```

Wrap programmatically in frontend:
- **Subject**: `Summer 2026 Internship — Naga Pavithra | MS Data Science @ Northeastern`
- **Greeting**: `Hi [Company] Team,`
- **Sign-off**: `Best,\nNaga Pavithra\nMS Data Science, Northeastern University\nhttps://linkedin.com/in/yourprofile`

Word count guard: if Gemini returns >80 words, call once more with "Shorten to under 80 words: " + previous output.

### 3. Email Preview
- Show full email (subject + body) in an editable textarea so user can tweak
- Word count badge on body
- **"Open in Email Client"** button → constructs `mailto:recipient?subject=...&body=...` and calls `window.location.href`
- Small note: "Attach your resume before sending"

### 4. Copy Buttons
- "Copy Subject" button
- "Copy Body" button
— fallback for users whose mailto doesn't work well

---

## Environment Variables (.env)

```
VITE_GEMINI_API_KEY=your_gemini_api_key
```

---

## Email Final Output Shape

```
Subject: Summer 2026 Internship — Naga Pavithra | MS Data Science @ Northeastern

Hi [Company] Team,

[Gemini body — <80 words, starts with "I read about [Company]..."]

I've attached my resume — excited to connect.

Best,
Naga Pavithra
MS Data Science, Northeastern University
https://linkedin.com/in/yourprofile
```

---

## Implementation Notes

1. **Gemini key in browser**: Use `VITE_GEMINI_API_KEY` — Vite exposes it to the client. Fine for local/personal use.
2. **mailto limitations**: Body text must be URL-encoded (`encodeURIComponent`). Some email clients truncate very long bodies — keep body short (already <80 words so this is fine).
3. **Editable preview**: Use a `<textarea>` for body so user can make quick edits before opening email client.
4. **Loading state**: Show spinner + "Generating..." while Gemini call is in flight.
5. **Error handling**: If Gemini fails, show error toast with retry button.

---

## Frontend UI Spec

- **Layout**: Single page, two sections — form top, preview bottom (or side-by-side on desktop)
- **Theme**: Dark, minimal, professional — monospace font for email preview
- **Generate button**: Shows spinner while calling Gemini
- **Preview section**: Editable subject field + editable body textarea + word count
- **CTA**: Large "Open in Email Client" button + smaller "Copy Subject" / "Copy Body" links
- **Reminder chip**: "📎 Remember to attach your resume"

---

## Build Order for Claude Code

1. `src/lib/gemini.js` — Gemini fetch + word count guard
2. `src/components/EmailForm.jsx` — input form
3. `src/components/EmailPreview.jsx` — preview, edit, mailto button, copy buttons
4. `src/App.jsx` — compose them
5. `README.md` — setup: npm install, add .env key, npm run dev

---

## Out of Scope (v1)
- Auto-send / SMTP
- Scheduling
- Auth
- History/log of sent emails