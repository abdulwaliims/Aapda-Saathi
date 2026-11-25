---
name: Expo web document compatibility
description: Why an Expo SDK 58 custom HTML wrapper can export successfully but leave a blank browser page
---

When customising Expo's HTML document on SDK 58, preserve the server document context's head and body nodes and attributes.

**Why:** Older custom-document examples only render children and a style reset. SDK 58 supplies the hydration scripts and generated styles through `useServerDocumentContext` from `expo-router/html`; omitting them silently produces a blank page even though TypeScript and static export succeed.

**How to apply:** Follow the installed router server's default document implementation. Check returned HTML includes external startup scripts, not just a successful HTTP response or an inline hydration flag.
