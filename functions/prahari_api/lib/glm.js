/**
 * QuickML GLM-4.7-Flash client (Catalyst AI credits, India DC).
 *
 * Auth: Zoho OAuth via a Self Client refresh token.
 *   Create at https://api-console.zoho.in -> Self Client
 *   Scope: QuickML.deployment.READ
 * Env vars (set in Catalyst function config / .env):
 *   ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN,
 *   CATALYST_PROJECT_ID (48036000000027001), CATALYST_ORG (60074831331)
 */

const ACCOUNTS_URL = "https://accounts.zoho.in/oauth/v2/token";

// CATALYST_* env names are reserved on deployed functions — use ZC_* with fallbacks.
const PROJECT_ID = process.env.ZC_PROJECT_ID || process.env.CATALYST_PROJECT_ID || "48036000000027001";
const ORG_ID = process.env.ZC_ORG || process.env.CATALYST_ORG || "60074831331";

let cachedToken = null;
let tokenExpiry = 0;

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiry - 60000) return cachedToken;
  const params = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: process.env.ZOHO_CLIENT_ID,
    client_secret: process.env.ZOHO_CLIENT_SECRET,
    refresh_token: process.env.ZOHO_REFRESH_TOKEN,
  });
  const res = await fetch(`${ACCOUNTS_URL}?${params}`, { method: "POST" });
  const data = await res.json();
  if (!data.access_token) throw new Error("OAuth refresh failed: " + JSON.stringify(data));
  cachedToken = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in || 3600) * 1000;
  return cachedToken;
}

/**
 * Chat completion against QuickML GLM.
 * messages: [{role: "system"|"user"|"assistant", content: string}]
 * NOTE: body shape follows the QuickML GLM chat docs; if the console's sample
 * request differs, adjust ONLY here.
 */
const GLM_MODEL = process.env.GLM_MODEL || "crm-di-glm47b_30b_it";

async function glmChat(messages, { temperature = 0.2, maxTokens = 2000, thinking = false } = {}) {
  const token = await getAccessToken();
  const url = `https://api.catalyst.zoho.in/quickml/v1/project/${PROJECT_ID}/glm/chat`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "CATALYST-ORG": ORG_ID,
      Authorization: `Zoho-oauthtoken ${token}`,
    },
    body: JSON.stringify({
      model: GLM_MODEL,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: false,
      chat_template_kwargs: { enable_thinking: thinking },
    }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`GLM ${res.status}: ${text.slice(0, 500)}`);
  const data = JSON.parse(text);
  // QuickML GLM returns {response, tool_calls, usage, model}
  return data.response ?? data.choices?.[0]?.message?.content ?? text;
}

/** Ask GLM for strict JSON; extracts the first JSON block from the reply. */
async function glmJSON(system, user, opts) {
  const raw = await glmChat(
    [
      { role: "system", content: system + "\nRespond ONLY with valid JSON. No markdown fences, no prose." },
      { role: "user", content: user },
    ],
    opts
  );
  const match = String(raw).match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!match) throw new Error("GLM returned no JSON: " + String(raw).slice(0, 300));
  try {
    return JSON.parse(match[0]);
  } catch (e) {
    throw new Error(`${e.message} :: RAW[${match[0].length}]: ${match[0].slice(0, 600)}`);
  }
}

/** Runs a promise but gives up after ms, without killing the underlying call. */
function withTimeout(promise, ms, fallback) {
  return Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(fallback), ms)),
  ]);
}

module.exports = { glmChat, glmJSON, withTimeout };
