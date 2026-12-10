# @oxiul/i18n

Managing i18n in a type-safe way.

## Usage

Define domain types:

```typescript
declare module "@oxiul/i18n" {
	interface Register {
		strictTranslations: true;
		canonicalResource: {
			common: typeof commonJson;
			specific: typeof specificJson;
		};
		resources: [
			{
				common: typeof commonJsonSpanish;
				specific: typeof specificJsonSpanish;
			},
			{
				common: typeof commonJsonFrench;
				specific: typeof specificJsonFrench;
			},
		];
		languages: ["en", "fr", "es"];
		baseLanguage: "en";
		defaultNamespace: "common";
	}
}
```

Use i18n in root layout / router:

```typescript
import path from "node:path";

import {
	createI18nContext,
	getDomain,
	getLanguageFromRequest,
	getBackendClient,
} from "@oxiul/i18n";
import { getBackendServer } from "@oxiul/i18n/server";

// Both on client and server
const domain = getDomain({
	baseLanguage: "en",
	languages: { en: true, fr: true, es: true },
	defaultNamespace: "common",
	namespaces: { common: true, specific: true },
});

const onRequest = async (request?: Request) => {
	const isServer = typeof window === "undefined";
	const initialLanguage = await getLanguageFromRequest({
		domain,
		headers: isServer && request ? request.headers : undefined,
		cookieName: "my-lang-cookie",
	});
	const getLocalePath = ({ language, namespace }) =>
		(isServer ? path.join(import.meta.dirname, "../../") : "/") +
		`locales/${language}/${namespace}.json`;
	const i18nContext = createI18nContext({
		domain,
		backend: (isServer ? getBackendServer : getBackendClient)(getLocalePath),
	});
	if (isServer) {
		i18nContext.on("init", () => console.log("On initialization"));
		await i18nContext.initialize(initialLanguage);
		const html = renderHtml(); // e.g. React generation
		const serializedI18nData = i18nContext.serializeContext();
		return {
			html,
			dehydratedState: serializedI18nData,
		};
	} else {
		const { dehydratedState: serializedI18nData } = extractFromHtml(); // e.g. JSON.parse(document.querySelector(..).innerHTML)
		await i18nContext.initialize(initialLanguage);
		await i18nContext.loadResources(serializedI18nData);
	}
};
```

### Tanstack integration

Use a separate entrypoint with Tanstack Start:

```typescript
import { getDomain } from "@oxiul/i18n";
import { setupI18nTanstackIntegration } from "@oxiul/i18n/tanstack";
import { createRouter } from "@tanstack/react-router";

const getLocalePath = ({ language, namespace }) =>
	(import.meta.env.SSR ? path.join(import.meta.dirname, "../../") : "/") +
	`locales/${language}/${namespace}.json`;

export const getRouter = async () => {
	const { applyI18nContext, i18nContext } = setupI18nTanstackIntegration({
		domain,
		cookieName: "app-language",
		backend: { getLocalePath },
	});
	// Use i18nContext here if needed

	const router = createRouter({ routeTree });
	await applyI18nContext(router);
	return router;
};
```
