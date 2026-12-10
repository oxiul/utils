import type { AnyRouter } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { Fragment } from "react";

import { getBackendClient } from "./backend";
import type { BackendRequest } from "./backend";
import { createI18nContext } from "./context";
import type { I18nContext, SerializedI18nData } from "./context";
import type { Domain, Namespace } from "./domain";
import { getLanguageFromRequest } from "./extraction";
import { getBackendServer } from "./server/backend";
import { empty } from "./utils/utils";

type BackendOptions<N extends Namespace = Namespace> = {
	getLocalePath: (request: BackendRequest<N>) => string;
};
export type IntegrationOptions<N extends Namespace = Namespace> = {
	domain: Domain;
	backend?: BackendOptions<N>;
	cookieName?: string;
};

const I18N_KEY = "__i18n__";

const resourceFetcher = createIsomorphicFn()
	.server(({ getLocalePath }: BackendOptions) =>
		getBackendServer(getLocalePath),
	)
	.client(({ getLocalePath }: BackendOptions) =>
		getBackendClient(getLocalePath),
	);

const getIsomorphicHeaders = createIsomorphicFn()
	.server(() => getRequestHeaders())
	.client(() => undefined);

export const setupI18nTanstackIntegration = ({
	domain,
	cookieName,
	backend,
}: IntegrationOptions): {
	applyI18nContext: <TRouter extends AnyRouter>(
		router: TRouter,
	) => Promise<void>;
	i18nContext: I18nContext;
} => {
	const i18nContext = createI18nContext({
		backend: backend ? resourceFetcher(backend) : undefined,
		domain,
	});
	const applyI18nContext = async <TRouter extends AnyRouter>(
		router: TRouter,
	) => {
		const initialLanguage = await getLanguageFromRequest({
			cookieName,
			domain,
			headers: getIsomorphicHeaders(),
		});
		const initializePromise = i18nContext.initialize(initialLanguage);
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
		const OriginalWrap = router.options.Wrap || Fragment;
		router.options.Wrap = ({ children }) => (
			<i18nContext.Provider>
				<OriginalWrap>{children}</OriginalWrap>
			</i18nContext.Provider>
		);
	};
	return { applyI18nContext, i18nContext };
};
