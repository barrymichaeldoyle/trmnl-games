import { bindings, defineConfig } from 'cf/config'

/**
 * The production companion Worker (D269; was wrangler.jsonc). `vite build` writes the Worker and its assets to
 * `.cloudflare/output`, and `pnpm deploy:web` ships them with `cf deploy --prebuilt`.
 */
export default defineConfig({
  accountId: '57fa9c5f2bc9dda93a108e887a81b419',
  worker: {
    name: 'trmnl-games',
    compatibilityDate: '2026-10-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/server.ts',
    observability: { enabled: true },
    domains: ['trmnlgames.com'],
    env: {
      TRMNL_CLIENT_ID: bindings.text('90prjumnczpk4vhkujs9ow'),
      TRMNL_CLIENT_ID_IDLE_ANGLER: bindings.text('nrqhjovlbkrmuehi2lscw'),
      TRMNL_CLIENT_ID_PAPER_LIVES: bindings.text('sefkp5hqy3vucx3zx36now'),
      // Set with `cf workers secrets update` (or the dashboard); values never live here.
      CLERK_SECRET_KEY: bindings.secret(),
      INSTALL_FLOW_KEY: bindings.secret(),
      // Public hero pages (D109): 60 server-rendered loads a minute per visitor IP (src/server/profileLimit.ts).
      PROFILE_LIMITER: bindings.rateLimit({ namespace: '56401', simple: { limit: 60, period: 60 } }),
    },
  },
})
