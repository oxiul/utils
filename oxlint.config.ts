import { getLintConfig } from "@oxiul/configs";

export default getLintConfig({
	env: { bun: true, node: true },
	overrides: [
		{
			files: ["oxiul.config.ts"],
			rules: { "no-template-curly-in-string": "off" },
		},
	],
	serverSide: { files: ["**/*.config.ts"] },
});
