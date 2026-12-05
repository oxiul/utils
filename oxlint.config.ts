import { getLintConfig } from "@oxiul/configs";

export default getLintConfig({
	env: { bun: true, node: true },
	overrides: [
		{
			files: ["utils/workflows.ts"],
			// Workflows user curly parenthesis in strings
			rules: { "no-template-curly-in-string": "off" },
		},
	],
	rules: {
		// Packages explicitly use barrel files
		"oxc/no-barrel-file": "off",
	},
	serverSide: {
		files: ["**/*.config.ts", "packages/i18n/src/backend-server.ts"],
	},
});
