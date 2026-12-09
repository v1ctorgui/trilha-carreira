import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { STATE_COOKIE, clearCookie, finishGoogleLogin, parseCookies, sessionCookie, signSession } = await import("@/server/auth");
        const url = new URL(request.url);
        const back = (error?: string) => {
          const h = new Headers({ location: error ? `/?login_error=${error}` : "/" });
          h.append("set-cookie", clearCookie(STATE_COOKIE));
          return { h };
        };
        const state = url.searchParams.get("state");
        const code = url.searchParams.get("code");
        const saved = parseCookies(request.headers.get("cookie"))[STATE_COOKIE];
        if (!code || !state || state !== saved) return new Response(null, { status: 302, headers: back("failed").h });

        try {
          const result = await finishGoogleLogin(code);
          if (!result.ok) return new Response(null, { status: 302, headers: back(result.reason).h });
          const { h } = back();
          h.append("set-cookie", sessionCookie(await signSession(result.userId)));
          return new Response(null, { status: 302, headers: h });
        } catch (e) {
          console.error("login:", e);
          return new Response(null, { status: 302, headers: back("failed").h });
        }
      },
    },
  },
});
