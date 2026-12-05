import fs from "node:fs/promises";

import type { ResourceKey } from "i18next";

import type { BackendRequest, ResourceFetcher } from "./backend";

export const getBackendServer =
	(
		prefix: string,
		getPath: (request: BackendRequest) => string,
	): ResourceFetcher =>
	async ({ language, namespace }) => {
		const fileContent = await fs.readFile(
			prefix + getPath({ language, namespace }),
		);
		const resource = JSON.parse(fileContent.toString("utf8")) as ResourceKey;
		return resource;
	};
