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
	getBackendServer,
	getBackendClient,
} from "@oxiul/i18n";

const domain = getDomain({
	baseLanguage: "en",
	languages: { en: true, fr: true, es: true },
	defaultNamespace: "common",
	namespaces: { common: true, specific: true },
});
// Both on client and server
const initialLanguage = getLanguageFromRequest({
	domain,
	// getRequest might be a framework-provided function
	headers: import.meta.env.SSR ? getRequest().headers : undefined,
	cookieName: "my-lang-cookie",
});
const getLocalePath = ({ language, namespace }) =>
	`locales/${language}/${namespace}.json`;
const absoluteLocaleDir = import.meta.env.SSR
	? path.join(import.meta.dirname, "../../")
	: "/";
const i18nContext = createI18nContext({
	domain,
	initialLanguage,
	backend: import.meta.env.SSR
		? getBackendServer(absoluteLocaleDir, getLocalePath)
		: getBackendClient(absoluteLocaleDir, getLocalePath),
	beforeInit: (instance) => {
		console.log("Before initialization", instance);
	},
	onInit: async (instance) => {
		console.log("On initialization", instance);
	},
});
// You may want to not await for this on server to let it initialize on the background
await i18nContext.initialize();

// On server, after render
const serializedI18nData = i18nContext.serializeContext();
// On client, before hydration
await i18nContext.loadResources(serializedI18nData);
await i18nContext.instance.changeLanguage(serializedI18nData.language);
```

### Tanstack integration

Use a separate entrypoint with Tanstack Router / Start:

```typescript
import { setupI18nTanstackIntegration } from "@oxiul/i18n/tanstack";

const i18nContext = createI18nContext(...);
const router = createTanStackRouter(...);
setupI18nTanstackIntegration({
	router,
	i18nContext,
	backend: {
		getLocalePath: ({ language, namespace }) => `locales/${language}/${namespace}.json`,
		serverPrefix: "../../",
		clientPrefix: "/",
	},
});
```
