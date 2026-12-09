# @oxiul/storage

Type-safe React state backed with an adapter. Define schemas once with `createStore`, reuse everywhere. Designed for local storage and similar abstractions.

Example:

```tsx
// app.tsx — shared by server and client
import { createStore } from "@oxiul/storage";
import type { StoreContextType, StoreOutputs } from "@oxiul/storage";
import { use } from "react";
import { z } from "zod";

const schemas = { count: z.number().catch(0) };
type Extra = { nowTimestamp: string };

const { StoreDataContext, StoredDataProvider, useStoreValue } = createStore(
	schemas,
	{ nowTimestamp: "" },
);

function Counter() {
	const { extra } = use(StoreDataContext);
	const [count, setCount, removeCount] = useStoreValue("count");
	return (
		<>
			<button onClick={() => void setCount((previous) => previous + 1)}>
				{count}
			</button>
			<button onClick={() => void removeCount()}>Reset</button>
			<time dateTime={extra.nowTimestamp}>{extra.nowTimestamp}</time>
		</>
	);
}

type Adapter = StoreContextType<StoreOutputs<typeof schemas>, Extra>;

export type Snapshot = {
	items: ReturnType<Adapter["getInitialItems"]>;
	extra: Adapter["extra"];
};

export function App({ snapshot }: { snapshot: Snapshot }) {
	const storage: Adapter = {
		getInitialItems: () => snapshot.items,
		extra: snapshot.extra,
		setItem: (key, value) => {
			document.cookie = `${key}=${value}; Path=/; SameSite=Lax`;
		},
		deleteItem: (key) => {
			document.cookie = `${key}=; Path=/; Max-Age=0; SameSite=Lax`;
		},
	};
	return (
		<StoredDataProvider storage={storage}>
			<Counter />
		</StoredDataProvider>
	);
}
```

```tsx
// server.tsx — run this handler for the page request
import { parseCookie } from "cookie";
import { renderToString } from "react-dom/server";

import { App } from "./app";
import type { Snapshot } from "./app";

export function handleRequest(request: Request) {
	const cookies = parseCookie(request.headers.get("cookie") ?? "");
	const snapshot: Snapshot = {
		items: { count: cookies.count ?? "0" },
		extra: { nowTimestamp: new Date().toISOString() },
	};

	const json = JSON.stringify(snapshot);
	// Return response with snapshot included
	// ...
}
```

```tsx
// client.tsx — hydrate with the snapshot embedded by the server
import { hydrateRoot } from "react-dom/client";

import { App } from "./app";
import type { Snapshot } from "./app";

const snapshot: Snapshot = ...; // Get snapshot from response

hydrateRoot(document.getElementById("root")!, <App snapshot={snapshot} />);
```
