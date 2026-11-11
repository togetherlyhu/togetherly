import packageJson from '../../../../package.json';

export function getCurrentVersion() {
	return {
		version: process.env.APP_VERSION || packageJson.version,
		commit: process.env.GIT_SHA || process.env.SOURCE_COMMIT || null
	};
}
