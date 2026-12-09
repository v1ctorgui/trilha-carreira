import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/google")({
  server: {
    handlers: {
      GET: async () => {
        const { env } = await import("@/server/db");
        const { STATE_COOKIE, cookie, redirectUri } = await import("@/server/auth");
        const state = crypto.randomUUID();
        const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
        url.search = new URLSearchParams({
          client_id: env("GOOGLE_CLIENT_ID"), redirect_uri: redirectUri(), response_type: "code",
          scope: "openid email profile", state, prompt: "select_account", hd: "programaleiloes.com",
        }).toString();
        return new Response(null, { status: 302, headers: { location: url.toString(), "set-cookie": cookie(STATE_COOKIE, state, 600) } });
      },
    },
  },
});
