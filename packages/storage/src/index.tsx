import type { StandardSchemaV1 } from "@standard-schema/spec";
import {
	createContext,
	useContext,
	useMemo,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import type { PropsWithChildren } from "react";

type Schema = StandardSchemaV1;
type Schemas = Record<string, Schema>;

export type StoreInputs<S extends Schemas> = {
	[K in keyof S & string]: StandardSchemaV1.InferInput<S[K]>;
};

export type StoreOutputs<S extends Schemas> = {
	[K in keyof S & string]: StandardSchemaV1.InferOutput<S[K]>;
};

type StoreUpdater<S extends Schemas, K extends keyof S & string> = (
	previous: StoreOutputs<S>[K],
) => StoreInputs<S>[K];

type StoreAction<S extends Schemas, K extends keyof S & string> =
	| StoreInputs<S>[K]
	| StoreUpdater<S, K>;

type StoreSetter<S extends Schemas, K extends keyof S & string> = {
	(update: StoreUpdater<S, K>): Promise<void>;
	// A union with unknown input loses the updater's contextual parameter type.
	// oxlint-disable-next-line typescript/unified-signatures
	(next: StoreAction<S, K>): Promise<void>;
};

export type StoreStates<S extends Schemas> = {
	[K in keyof S & string]: [
		value: StoreOutputs<S>[K],
		setValue: StoreSetter<S, K>,
		deleteValue: () => Promise<void>,
	];
};

type SerializedValues<Values extends object> = Partial<
	Record<keyof Values & string, string>
>;
type WriteResult = void | Promise<void>;

export type StoreData<Values extends object, Extra extends object> = {
	values: Values;
	extra: Extra;
};

export type StoreContextType<Outputs extends object, Extra extends object> = {
	getInitialItems: () => SerializedValues<Outputs>;
	extra: Extra;
	setItem: <K extends keyof Outputs & string>(
		key: K,
		value: Outputs[K],
	) => WriteResult;
	deleteItem: (key: keyof Outputs & string) => WriteResult;
};

export type StoreDataContextType<
	S extends Schemas,
	Extra extends object,
> = StoreData<StoreStates<S>, Extra> & { isFirstRender: boolean };

const empty = () => {
	/* empty */
};
const completedWrite = Promise.resolve();
const skipWrite = () => completedWrite;
const subscribe = () => empty;
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const parseStoredValue = (value: string | undefined): unknown => {
	if (value === undefined) {
		return undefined;
	}
	try {
		return JSON.parse(value) as unknown;
	} catch {
		return value;
	}
};

const validateSchema = (schema: Schema, input: unknown) => {
	const result = schema["~standard"].validate(input);
	if ("then" in result) {
		void result.catch(empty);
		throw new Error("Storage schemas must validate synchronously");
	}
	if (result.issues) {
		throw new Error(result.issues.map((issue) => issue.message).join(", "));
	}
	return result.value;
};

export const createStore = <S extends Schemas, Extra extends object>(
	schemas: S,
	defaultExtra: Extra,
) => {
	type Inputs = StoreInputs<S>;
	type Outputs = StoreOutputs<S>;
	type Key = keyof S & string;
	type Action = StoreAction<S, Key>;
	type Actions = {
		key: Key;
		update: (action: Action) => Promise<void>;
		remove: () => Promise<void>;
	};
	type Context = StoreDataContextType<S, Extra>;

	const entries = Object.entries(schemas) as [Key, Schemas[string]][];
	const defaults: [Key, unknown][] = [];
	const invalidSchemas: { key: Key; error: unknown }[] = [];
	for (const [key, schema] of entries) {
		try {
			defaults.push([key, validateSchema(schema, undefined)]);
		} catch (error) {
			invalidSchemas.push({ error, key });
		}
	}
	if (invalidSchemas.length !== 0) {
		const keys = invalidSchemas
			.map(({ key }) => JSON.stringify(key))
			.join(", ");
		throw new AggregateError(
			invalidSchemas.map(({ error }) => error),
			`Storage schemas must accept undefined. Invalid keys: ${keys}`,
		);
	}

	const getStoreValuesFromInitialValues = (
		serialized: SerializedValues<Outputs> = {},
	): Outputs =>
		Object.fromEntries(
			entries.map(([key, schema]) => {
				const value = Object.hasOwn(serialized, key)
					? serialized[key]
					: undefined;
				return [key, validateSchema(schema, parseStoredValue(value))];
			}),
		) as Outputs;

	const getStates = (values: Outputs, actions: Actions[]): StoreStates<S> =>
		Object.fromEntries(
			actions.map(({ key, update, remove }) => [
				key,
				[values[key], update, remove],
			]),
		) as StoreStates<S>;

	const StoreDataContext = createContext<Context>({
		extra: defaultExtra,
		isFirstRender: true,
		values: getStates(
			Object.fromEntries(defaults) as Outputs,
			entries.map(([key]) => ({ key, remove: skipWrite, update: skipWrite })),
		),
	});

	const useStoreValue = <K extends Key>(key: K): StoreStates<S>[K] =>
		useContext(StoreDataContext).values[key];

	const StoredDataProvider = ({
		children,
		storage,
	}: PropsWithChildren<{ storage: StoreContextType<Outputs, Extra> }>) => {
		const mounted = useSyncExternalStore(
			subscribe,
			getClientSnapshot,
			getServerSnapshot,
		);
		const [data, setData] = useState<StoreData<Outputs, Extra>>(() => ({
			extra: storage.extra,
			values: getStoreValuesFromInitialValues(storage.getInitialItems()),
		}));
		const { extra, values } = data;
		const latestData = useRef(data);
		const pendingWrite = useRef(completedWrite);
		const actions = useMemo(() => {
			const writeValue = (
				key: Key,
				schema: Schema,
				getInput: () => Inputs[Key] | undefined,
			) => {
				const write = async () => {
					const input = getInput();
					const value = validateSchema(schema, input) as Outputs[Key];
					await Promise.resolve(
						input === undefined
							? storage.deleteItem(key)
							: storage.setItem(key, value),
					);
					const previous = latestData.current;
					const next = {
						...previous,
						values: { ...previous.values, [key]: value },
					};
					latestData.current = next;
					setData(next);
				};
				const result = pendingWrite.current.then(write);
				// Keep later writes running after a rejection; the caller still gets the error.
				pendingWrite.current = result.catch(empty);
				return result;
			};
			return entries.map(([key, schema]) => ({
				key,
				remove: () => writeValue(key, schema, () => undefined),
				update: (action: Action) =>
					writeValue(key, schema, () =>
						typeof action === "function"
							? (action as StoreUpdater<S, Key>)(latestData.current.values[key])
							: action,
					),
			}));
		}, [storage]);
		const states = useMemo(() => getStates(values, actions), [values, actions]);
		const context = useMemo(
			() => ({ extra, isFirstRender: !mounted, values: states }),
			[states, extra, mounted],
		);
		return <StoreDataContext value={context}>{children}</StoreDataContext>;
	};

	return {
		StoreDataContext,
		StoredDataProvider,
		getStoreValuesFromInitialValues,
		useStoreValue,
	};
};
