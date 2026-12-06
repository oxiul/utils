import type { BackendModule, ResourceKey } from "i18next";

import type { Language, Namespace, NamespaceBundle } from "./domain";

export type BackendRequest<N extends Namespace = Namespace> = {
	language: Language;
	namespace: N;
};
export type ResourceFetcher = <N extends Namespace>(
	request: BackendRequest<N>,
) => Promise<NamespaceBundle<N>>;

export const getBackendModule = (
	fetchResource: ResourceFetcher,
): BackendModule => ({
	init: () => {
		/* empty */
	},
	// Improper types in i18next
	// oxlint-disable-next-line typescript/no-misused-promises typescript/strict-void-return
	read: async (language, namespace) => {
		try {
			return await fetchResource({ language, namespace });
		} catch (error) {
			// oxlint-disable-next-line no-console
			console.error(`Failed to load ${language}/${namespace} i18n translation`);
			throw error;
		}
	},
	type: "backend",
});

export const getBackendClient =
	(
		prefix: string,
		getPath: (request: BackendRequest) => string,
	): ResourceFetcher =>
	async ({ language, namespace }) => {
		const response = await fetch(prefix + getPath({ language, namespace }));
		if (!response.ok) {
			throw new Error(
				`Error while fetching translation file ${language}/${namespace}: [${response.status}] ${response.statusText}`,
			);
		}
		return response.json() as Promise<ResourceKey>;
	};
