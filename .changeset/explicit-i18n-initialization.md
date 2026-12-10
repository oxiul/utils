---
"@oxiul/i18n": minor
---

Pass the initial language to `initialize(initialLanguage)` instead of `createI18nContext`. Initialization is required before loading namespaces or changing the language. Tanstack integration is reworked. Backend handlers simplified to a single argument.
