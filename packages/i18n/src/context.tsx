import { createInstance } from "i18next";
import type { TFunction, i18n } from "i18next";
import { createNanoEvents } from "nanoevents";
import type { PropsWithChildren } from "react";
import { I18nextProvider } from "react-i18next";

import { getBackendModule } from "./backend";
import type { Language, Namespace, NamespaceBundle, getDomain } from "./domain";

const addFormatters = (instance: i18n, baseLanguage: Language) => {
	// oxlint-disable-next-line typescript/no-non-null-assertion
	const formatter = instance.services.formatter!;
	formatter.add("and", (messages: string | string[], language) => {
		if (!Array.isArray(messages)) {
			return messages;
		}
		if (!("ListFormat" in Intl)) {
			return messages.join(", ");
		}
		return new Intl.ListFormat(language || baseLanguage).format(messages);
	});
	formatter.add(
		// Inline plural format
		// Translation: `{ "foo": "Creating {{countVar, plural(one:item;other:{count} items)}}" }`
		// Resolves `t("foo", {countVar: 3})` to `Creating 3 items`
		"plural",
		(value: number, lng, options: Record<Intl.LDMLPluralRule, string>) => {
			if (!("PluralRules" in Intl)) {
				return options.other.replace("{count}", value.toString());
			}
			const pluralRules = new Intl.PluralRules(lng || baseLanguage);
			const result = pluralRules.select(value);
			return (options[result] || options.other).replace(
				"{count}",
				value.toString(),
			);
		},
	);
};

export const createI18nContext = <D extends ReturnType<typeof getDomain>>({
	domain,
	initialLanguage,
	backend,
}: {
	domain: D;
	initialLanguage: Language;
	backend?: Parameters<typeof getBackendModule>[0];
}) => {
	const instance = createInstance({
		defaultNS: domain.defaultNamespace,
		fallbackLng: domain.baseLanguage,
		interpolation: {
			// React doesn't need to escape values
			escapeValue: false,
		},
		ns: [],
		partialBundledLanguages: true,
		postProcess: "capitalize",
		supportedLngs: Object.keys(domain.languages),
	});
	if (backend) {
		instance.use(getBackendModule(backend));
	}
	const events = createNanoEvents<{
		init: () => void;
		changeLanguage: (language: Language) => void;
	}>();
	let initializePromise: Promise<void> | undefined = undefined;
	const ensureInitialized = async (language: Language = initialLanguage) => {
		if (!initializePromise) {
			initializePromise = new Promise((resolve, reject) => {
				void instance.init({ lng: language }, (error: Error | undefined) => {
					if (error) {
						reject(error);
						return;
					}
					addFormatters(instance, domain.baseLanguage);
					instance.on("languageChanged", (nextLanguage) => {
						if (domain.isLanguage(nextLanguage)) {
							queueMicrotask(() => events.emit("changeLanguage", nextLanguage));
						}
					});
					resolve();
					events.emit("init");
				});
			});
		}
		return initializePromise;
	};
	// oxlint-disable-next-line sort-keys
	return {
		Provider: ({ children }: PropsWithChildren) => (
			<I18nextProvider i18n={instance}>{children}</I18nextProvider>
		),
		// Preferrably not use it on the user side
		_instance: instance as i18n,
		...events,
		getNamespacedTranslation: <N extends Namespace>(namespace: N) =>
			instance.getFixedT(instance.language, namespace),
		getTranslation: (): TFunction => instance.getFixedT(instance.language),
		initialize: () => ensureInitialized(initialLanguage),
		loadNamespaces: async (...namespaces: Namespace[]) => {
			await ensureInitialized();
			return new Promise<void>((resolve, reject) => {
				void instance.loadNamespaces(
					[domain.defaultNamespace, ...namespaces],
					(error: Error | undefined) => {
						if (error) {
							reject(error);
						} else {
							resolve();
						}
					},
				);
			});
		},
		changeLanguage: async (language: Language) => {
			await ensureInitialized(language);
			await instance.changeLanguage(language);
		},
		loadResources: async ({ language, data }: SerializedI18nData) => {
			await ensureInitialized(language);
			for (const [lng, namespaces] of Object.entries(data)) {
				if (namespaces === undefined) {
					continue;
				}
				for (const [namespace, resource] of Object.entries(namespaces)) {
					if (resource === undefined) {
						continue;
					}
					instance.addResourceBundle(lng, namespace, resource, true, true);
				}
			}
			await instance.changeLanguage(language);
		},
		serializeContext: (): SerializedI18nData => {
			const { language } = instance;
			if (!domain.isLanguage(language)) {
				throw new Error(
					`Cannot serialize unsupported language: ${language as string}`,
				);
			}
			return {
				data: instance.store.data,
				language,
			};
		},
		...domain,
	};
};

export type I18nContext = ReturnType<typeof createI18nContext>;
export type SerializedI18nData = {
	language: Language;
	data: Partial<Record<Language, { [N in Namespace]?: NamespaceBundle<N> }>>;
};
