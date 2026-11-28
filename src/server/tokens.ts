import { decrypt } from './crypto';
import { env } from './env';
import { anyMember, userTokenEnc } from './store';

/**
 * GitHub token for background work: the requesting user's OAuth token, else
 * any member's, else the app-level GITHUB_TOKEN. Tokens never travel in job payloads.
 */
export async function githubTokenFor(userId: string | null, repoId?: string): Promise<string | undefined> {
  const candidates = [userId, repoId ? await anyMember(repoId) : null].filter((v): v is string => Boolean(v));
  for (const id of candidates) {
    const enc = await userTokenEnc(id);
    if (enc) {
      try {
        return decrypt(enc, env().NEXTAUTH_SECRET);
      } catch {
        // Secret rotated: fall through to the next option.
      }
    }
  }
  return env().GITHUB_TOKEN;
}
