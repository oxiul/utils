import { getKnipConfig } from "@oxiul/configs";

export default getKnipConfig({
	options: { eslint: false, vitest: false, workspaces: true },
});
