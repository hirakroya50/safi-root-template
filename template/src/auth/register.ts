export async function registerViaServer(input: {
  email: string
  password: string
  userMetadata?: Record<string, unknown>
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const response = await fetch('/api/auth/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: input.email.trim(),
      password: input.password,
      ...(input.userMetadata ? { userMetadata: input.userMetadata } : {}),
    }),
  })
  if (response.status === 204) return { ok: true }
  const body = (await response.json().catch(() => ({}))) as { error?: string }
  return {
    ok: false,
    error: body.error || `Sign-up failed (${response.status}).`,
  }
}