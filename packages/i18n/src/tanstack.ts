import { createIsomorphicFn } from "@tanstack/react-start";
import type { AnyRouter } from "@tanstack/router-core";

import { getBackendModule } from "./backend";
import type { BackendRequest } from "./backend";
import { getBackendClient } from "./backend-client";
import { getBackendServer } from "./backend-server";
import type { I18nContext, SerializedI18nData } from "./context";
import type { Namespace } from "./domain";
import { empty } from "./utils/utils";

type BackendOptions<N extends Namespace = Namespace> = {
	getLocalePath: (request: BackendRequest<N>) => string;
	serverPrefix: string;
	clientPrefix: string;
};
export type IntegrationOptions<
	TRouter extends AnyRouter,
	N extends Namespace = Namespace,
> = {
	router: TRouter;
	i18nContext: I18nContext;
	backend: BackendOptions<N>;
};

const I18N_KEY = "__i18n__";

const resourceFetcher = createIsomorphicFn()
	.server(({ getLocalePath, serverPrefix }: BackendOptions) =>
		getBackendServer(serverPrefix, getLocalePath),
	)
	.client(({ getLocalePath, clientPrefix }: BackendOptions) =>
		getBackendClient(clientPrefix, getLocalePath),
	);

export const setupI18nTanstackIntegration = <TRouter extends AnyRouter>({
	router,
	i18nContext,
	backend,
}: IntegrationOptions<TRouter>) => {
	i18nContext.instance.use(getBackendModule(resourceFetcher(backend)));
	const initializePromise = i18nContext.initialize();
	const originalDehydrate = router.options.dehydrate || empty;
	const originalHydrate = router.options.hydrate || empty;
	router.options.dehydrate = async () => {
		await initializePromise;
		// oxlint-disable-next-line typescript/no-unsafe-return
		return {
			...(await originalDehydrate()),
			[I18N_KEY]: i18nContext.serializeContext(),
		};
	};
	router.options.hydrate = async (
		dehydrated: Record<typeof I18N_KEY, SerializedI18nData>,
	) => {
		await originalHydrate(dehydrated);
		await i18nContext.loadResources(dehydrated[I18N_KEY]);
		await i18nContext.loadNamespaces(i18nContext.defaultNamespace);
	};
};
