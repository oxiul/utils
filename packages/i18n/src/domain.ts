import type { ResourceKey } from "i18next";

import type { ValidateResources } from "./utils/types";

// We need this interface to be extendable and empty
// oxlint-disable-next-line typescript/consistent-type-definitions typescript/no-empty-interface typescript/no-empty-object-type
export interface Register {}

type Defaults = {
	strictTranslations: true;
	canonicalResource: Record<string, Record<string, string>>;
	resources: [];
	languages: readonly string[];
	baseLanguage: string;
	defaultNamespace: string;
};

type Setting<
	K extends keyof Defaults,
	Fallback = Defaults[K],
> = K extends keyof Register ? Register[K] : Fallback;

type ValidatedResources = ValidateResources<
	Setting<"canonicalResource">,
	Setting<"resources">
>;

export type Language = Setting<"languages">[number];
// oxlint-disable-next-line typescript/no-duplicate-type-constituents
export type BaseLanguage = Setting<"baseLanguage"> & Language;
export type Namespace = keyof Setting<"canonicalResource">;
type DefaultNamespace = [Setting<"defaultNamespace">] extends [Namespace]
	? Setting<"defaultNamespace">
	: never;

export type NamespaceBundle<N extends Namespace> = Setting<
	"canonicalResource",
	Record<string, ResourceKey>
>[N];

type ResourceCheck =
	Setting<"strictTranslations"> extends true
		? [ValidatedResources] extends [never]
			? {
					readonly "Registered translation resources must match canonicalResource": never;
				}
			: unknown
		: unknown;

export const getDomain = (
	opts: {
		baseLanguage: BaseLanguage;
		languages: Record<Setting<"languages">[number], true>;
		defaultNamespace: DefaultNamespace;
		namespaces: Record<keyof Setting<"canonicalResource">, true>;
		// oxlint-disable-next-line typescript/no-redundant-type-constituents
	} & ResourceCheck,
) => ({
	...opts,
	isLanguage: (input: string): input is Language =>
		// oxlint-disable-next-line typescript/no-unnecessary-type-assertion
		Object.keys(opts.languages).includes(input as Language),
	isNamespace: (input: string): input is Namespace =>
		// oxlint-disable-next-line typescript/no-unnecessary-type-assertion
		Object.keys(opts.namespaces).includes(input as Namespace),
});

export type Domain = ReturnType<typeof getDomain>;

declare module "i18next" {
	// oxlint-disable-next-line typescript/consistent-type-definitions
	interface CustomTypeOptions {
		defaultNS: DefaultNamespace;
		resources: Setting<"canonicalResource">;
	}
}
