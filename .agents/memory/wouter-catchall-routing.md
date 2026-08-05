---
name: Wouter v3 catch-all routing
description: The correct catch-all pattern for wouter v3 with regexparam v3 is /* not /:rest*
---

In wouter v3 with regexparam v3, the pattern `/:rest*` is parsed by the `:` branch (named param), NOT the `*` branch (wildcard). It generates the regex `/([^/]+?)\/?$` which only matches a single path segment.

**Why:** `/:rest*` starts with `:`, so regexparam treats it as a named parameter called `rest*`. The `*` suffix is ignored. The resulting regex only matches ONE segment, so paths like `/market/BTC` silently fail to match and the component never renders (blank screen, no console errors).

**How to apply:** Whenever you need a catch-all route in wouter v3 (e.g. for a protected route wrapper), use `/*` instead of `/:rest*`:

```tsx
// WRONG — only matches single-segment paths like /dashboard, /market
<Route path="/:rest*" component={ProtectedRoutes} />

// CORRECT — matches /dashboard, /market, /market/BTC, etc.
<Route path="/*" component={ProtectedRoutes} />
```

`/*` generates the regex `/(.*)\/?$` which correctly matches zero or more path segments.

This project's fix: `artifacts/cryptosphere/src/App.tsx` outer Switch uses `/*` as the final catch-all route for ProtectedRoutes.
