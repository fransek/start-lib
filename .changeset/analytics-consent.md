---
"@fransek/start": minor
---

Add `analytics.requireConsent` to the config and `setAnalyticsConsent` to `@fransek/start/analytics`, so an application with a cookie banner can hold PostHog in the browser until the visitor answers, and keep it cookieless after a refusal.
