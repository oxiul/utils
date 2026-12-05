import type { Config } from "@oxiul/configs";
import { getCheckJob } from "@oxiul/configs/workflows";

import { workflows } from "./utils/workflows.ts";

export default {
	preCommitCommands: [
		"bun install --frozen-lockfile",
		"bun typecheck",
		"bun lint",
		"bun format:verify",
		"bun oxiul:verify",
	],
	workflows: {
		jobs: {
			build: getCheckJob({
				name: "Build",
				steps: [{ run: "bun run build" }],
			}),
		},
		workflows,
	},
} satisfies Config;
