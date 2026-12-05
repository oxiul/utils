type Equals<X, Y> =
	// oxlint-disable-next-line no-magic-numbers
	(<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2
		? true
		: false;

type ResourceMatches<Canonical, Resources extends readonly unknown[]> = {
	[I in keyof Resources]: Equals<Canonical, Resources[I]>;
};

export type ValidateResources<
	Canonical,
	Resources extends readonly unknown[],
> = false extends ResourceMatches<Canonical, Resources>[number]
	? never
	: Canonical;
