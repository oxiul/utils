import { createInstance } from "i18next";
import type { TFunction, i18n } from "i18next";
import type { PropsWithChildren } from "react";
import { I18nextProvider } from "react-i18next";

import { getBackendModule } from "./backend";
import type { Language, Namespace, NamespaceBundle, getDomain } from "./domain";
import { promisifyEvent } from "./utils/promise";

const addFormatters = (instance: i18n, baseLanguage: Language) => {
	/* oxlint-disable typescript/no-non-null-assertion */
	instance.services.formatter!.add("and", (messages: string[], lng) => {
		if (!("ListFormat" in Intl)) {
			return messages.join(", ");
		}
		return new Intl.ListFormat(lng || baseLanguage).format(messages);
	});
	instance.services.formatter!.add(
		// Inline plural format
		// Translation: `{ "foo": "Creating {{countVar, plural(one:item;other:{count} items)}}" }`
		// Resolves `t("foo", {countVar: 3})` to `Creating 3 items`
		"plural",
		(
			value: number,
			lng: string | undefined,
			options: Record<Intl.LDMLPluralRule, string>,
		) => {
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
	/* oxlint-enable typescript/no-non-null-assertion */
};

export const createI18nContext = <D extends ReturnType<typeof getDomain>>({
	domain,
	initialLanguage,
	beforeInit,
	backend,
	onInit,
}: {
	domain: D;
	initialLanguage: Language;
	backend?: Parameters<typeof getBackendModule>[0];
	beforeInit?: (instance: i18n) => void;
	onInit?: (instance: i18n) => Promise<void>;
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
	beforeInit?.(instance);
	const ensureInitialized = async (language: Language = initialLanguage) => {
		if (instance.isInitialized) {
			return;
		}
		if (instance.isInitializing) {
			return promisifyEvent((listener) => {
				instance.on("initialized", listener);
				return () => instance.off("initialized", listener);
			});
		}
		await instance.init({ lng: language });
		addFormatters(instance, domain.baseLanguage);
		await onInit?.(instance);
	};
	return {
		Provider: ({ children }: PropsWithChildren) => (
			<I18nextProvider i18n={instance}> {children} </I18nextProvider>
		),
		getNamespacedTranslation: <N extends Namespace>(namespace: N) =>
			instance.getFixedT(instance.language, namespace),
		getTranslation: (): TFunction => instance.getFixedT(instance.language),
		initialize: () => ensureInitialized(initialLanguage),
		instance: instance as i18n,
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
