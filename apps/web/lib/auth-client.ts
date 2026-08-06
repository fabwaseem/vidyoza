import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

/*
  Talks to Better Auth through the same-origin proxy at /api/auth — the
  dedicated rewrite in next.config.ts forwards it to the API with the path
  intact, so no baseURL is needed here.
*/
export const authClient = createAuthClient({
  plugins: [emailOTPClient()],
});

export const { useSession, signIn, signUp, signOut } = authClient;
