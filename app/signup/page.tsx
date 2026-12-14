import { redirect } from 'next/navigation';

/**
 * /signup — Redirects directly into the combined /onboarding flow
 * while preserving any query params (?plan=, ?code=, ?interval=).
 */
export default async function SignupRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && value.trim()) {
      qs.set(key, value);
    }
  }
  const query = qs.toString();
  redirect(query ? `/onboarding?${query}` : '/onboarding');
}
