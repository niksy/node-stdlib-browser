/**
 * @typedef {import('querystring').escape} qsEscape
 * @typedef {import('querystring').unescape} qsUnescape
 */

import { Buffer as ByteBuffer } from 'buffer';
import { encode, parse as parseQuery, stringify } from 'querystring-es3';

/**
 * @type {qsEscape}
 */
function qsEscape(string) {
	return encodeURIComponent(string);
}

/**
 * @type {qsUnescape}
 */
function qsUnescape(string) {
	try {
		return decodeURIComponent(string);
	} catch (error) {
		if (!(error instanceof URIError)) {
			throw error;
		}
		// Decode valid escapes as bytes, then read the whole buffer as UTF-8.
		const bytes = string.replace(/%[\da-f]{2}/gi, (encoded) =>
			String.fromCodePoint(Number.parseInt(encoded.slice(1), 16))
		);
		return ByteBuffer.from(bytes, 'latin1').toString();
	}
}

/**
 * @type {typeof parseQuery}
 */
function parse(string, separator, equals, options) {
	try {
		return parseQuery(string, separator, equals, options);
	} catch (error) {
		if (!(error instanceof URIError)) {
			throw error;
		}
		// Repair malformed escapes without turning encoded delimiters into syntax.
		const repaired = string.replace(
			/(?:%[89a-f][\da-f])+|%(?![\da-f]{2})/gi,
			(part) => qsEscape(qsUnescape(part))
		);
		return parseQuery(repaired, separator, equals, options);
	}
}

const decode = parse;

const api = {
	decode,
	encode,
	parse,
	stringify,
	escape: qsEscape,
	unescape: qsUnescape
};

export default api;

export {
	decode,
	encode,
	parse,
	stringify,
	qsEscape as escape,
	qsUnescape as unescape
};
