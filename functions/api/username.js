const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
});

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost({ request, env }) {
  if (!env.USERNAMES) return json({ error: "Username service is not configured yet." }, 503);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Invalid request." }, 400); }

  if (typeof body.username !== "string" || typeof body.claimToken !== "string") {
    return json({ error: "A username and claim token are required." }, 400);
  }

  const username = body.username.normalize("NFKC").trim().replace(/\s+/g, " ");
  if (username.length < 2 || username.length > 20 || !/^[\p{L}\p{N}_ -]+$/u.test(username)) {
    return json({ error: "Use 2–20 letters, numbers, spaces, hyphens, or underscores." }, 400);
  }
  if (!/^[a-f0-9]{64}$/i.test(body.claimToken)) {
    return json({ error: "Invalid browser claim token." }, 400);
  }

  const usernameKey = username.toLocaleLowerCase("en-US");
  const tokenHash = await sha256(body.claimToken);

  try {
    await env.USERNAMES.prepare(
      "INSERT INTO usernames (username_key, username, claim_token_hash) VALUES (?, ?, ?) ON CONFLICT(username_key) DO NOTHING"
    ).bind(usernameKey, username, tokenHash).run();

    const existing = await env.USERNAMES.prepare(
      "SELECT username, claim_token_hash FROM usernames WHERE username_key = ?"
    ).bind(usernameKey).first();

    if (!existing || existing.claim_token_hash !== tokenHash) {
      return json({ error: "That username is already taken." }, 409);
    }

    return json({ ok: true, username: existing.username });
  } catch {
    return json({ error: "The username service is temporarily unavailable." }, 503);
  }
}
// A browser visit uses GET. Return a clear API response instead of allowing
// the request to look like a missing page or a static-site fallback.
export async function onRequestGet() {
  return json({ ok: false, error: "Use POST to claim a username.", endpoint: "NEXUS username API" }, 405);
}
