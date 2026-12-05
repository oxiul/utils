import type { ResourceKey } from "i18next";

import type { BackendRequest, ResourceFetcher } from "./backend";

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
