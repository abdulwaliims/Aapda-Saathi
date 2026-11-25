---
name: Production query context
description: Why generated API hooks need a singleton React Query context in browser production builds
---

Ensure the browser provider and generated API hooks resolve the same React Query module.

**Why:** Different React peer variants in the pnpm workspace produced two React Query contexts in the production bundle. The plan page crashed with “No QueryClient set” even though the provider existed and the development preview worked. Type checks, builds, and a development screenshot did not detect it.

**How to apply:** Preserve React Query deduplication when changing package resolution. For a regression involving context providers, verify the built production assets with a saved-plan fixture, rather than relying on Vite development behavior.
