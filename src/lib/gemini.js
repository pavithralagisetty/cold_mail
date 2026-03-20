const API_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-pro-preview:generateContent";

function buildPrompt(companyName, role, companyDesc) {
  let prompt = `You are writing a cold outreach internship email. Keep it STRICTLY UNDER 80 WORDS. Be concise, confident, startup-friendly.

CANDIDATE RESUME CONTEXT:
- Naga Pavithra Lagisetty, MS Data Science at Northeastern University (4.0 GPA)
- ML Intern at Shezaar: built CLIP-based multimodal recommendation engine, Chrome extension for large-scale scraping, LLM-powered semantic analysis
- Data Scientist Intern at AtkinsRealis: YOLOv7 vehicle detection (85% accuracy), MLOps pipeline on Azure ML
- ML Research Intern: ResNet50+SVM corn disease classification (95% accuracy), published at ICTEST 2024
- SDE Intern at ESI Software: Spring Boot + Neo4j, RESTful APIs, graph data modeling
- Projects: Rescueline (1st place NEU AI Hackathon) — real-time triage with Twilio + ElevenLabs voice AI; LeadCatch (2nd place Yconic AI Hackathon) — AI chat assistant converting missed calls to bookings
- Skills: Python, ML, AI, NLP, RAG, LangChain, TensorFlow, Docker, AWS, Azure, React, LLMs (GPT-4, Claude, LLaMA)
- 2× AI hackathon winner ($2000+ in winnings)

RULES:
- Para 1: Start with exactly ONE line about what ${companyName} is doing and why it excites you — make it specific to the company, not generic
- Para 2: Then immediately connect it to relevant experience from the resume above that makes the candidate a great fit for this company
- Para 3: Mention I am currently pursuing a Master's in Data Science at Northeastern University with a 4.0 GPA. Won 2 AI hackathons took home $2000+ in winnings. Published research paper in IEEE.
- Para 4: Mention i am looking for summer internships availability: April 28 – December 31
- Para 5: End with: "I've attached my resume — excited to connect."
- Tone: direct, energetic, not sycophantic
- Output ONLY the email body. No subject. No greeting. No sign-off.`;

  if (companyDesc) {
    prompt += `\n- Company description: "${companyDesc}" — use this to write the opening line about what the company does and to pick the most relevant resume experiences.`;
  }

  if (role) {
    prompt += `\n- The role is "${role}" — specifically highlight resume experiences most relevant to this role.`;
  }

  return prompt;
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

async function callGemini(prompt) {
  const key = import.meta.env.VITE_GEMINI_API_KEY;
  if (!key || key === "your_gemini_api_key") {
    throw new Error("Set VITE_GEMINI_API_KEY in your .env file");
  }

  const res = await fetch(`${API_URL}?key=${key}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
}

export async function generateEmail(companyName, role, companyDesc) {
  const prompt = buildPrompt(companyName, role, companyDesc);
  let body = await callGemini(prompt);

  // Word count guard — retry once if over 80 words
  if (countWords(body) > 80) {
    body = await callGemini(
      `Shorten this to STRICTLY under 80 words. Keep the same tone and all key details. Output ONLY the shortened email body:\n\n${body}`
    );
  }

  return body;
}
