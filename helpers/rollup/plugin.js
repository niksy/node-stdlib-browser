'use strict';

/**
 * @typedef {import('rollup')} rollup
 * @typedef {import('rollup').WarningHandlerWithDefault} rollup.WarningHandlerWithDefault
 */

/**
 * @type {rollup.WarningHandlerWithDefault}
 */
function handleCircularDependancyWarning(warning, warningHandler) {
	const packagesWithCircularDependencies = [
		'util/',
		'assert/',
		'readable-stream/',
		'crypto-browserify/'
	];
	if (
		!(
			warning.code === 'CIRCULAR_DEPENDENCY' &&
			packagesWithCircularDependencies.some((modulePath) => {
				// Handle both Rollup 3 (warning.importer) and Rollup 4 (warning.ids/message) APIs
				const importer = /** @type {any} */ (warning).importer;
				const ids = /** @type {any} */ (warning).ids;
				const message = warning.message || '';

				if (
					typeof importer === 'string' &&
					importer.includes(modulePath)
				) {
					return true;
				}
				if (
					Array.isArray(ids) &&
					ids.some(
						(id) =>
							typeof id === 'string' && id.includes(modulePath)
					)
				) {
					return true;
				}
				if (message.includes(modulePath)) {
					return true;
				}
				return false;
			})
		)
	) {
		warningHandler(warning);
	}
}

module.exports.handleCircularDependancyWarning =
	handleCircularDependancyWarning;
