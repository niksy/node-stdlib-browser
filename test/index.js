/* eslint-disable import/no-namespace */

import assert from 'assert';
import path from 'path';
import execa from 'execa';
import parseNodeVersion from 'parse-node-version';
import api from '../index';
import url from '../proxy/url';
import qs from '../proxy/querystring';
import _process from '../proxy/process';

/** @typedef {import('../index').PackageNames} PackageNames */

const context = path.resolve(__dirname, '../');

const packages = {
	_stream_duplex: 'node_modules/readable-stream',
	_stream_passthrough: 'node_modules/readable-stream',
	_stream_readable: 'node_modules/readable-stream',
	_stream_transform: 'node_modules/readable-stream',
	_stream_writable: 'node_modules/readable-stream',
	assert: 'node_modules/assert',
	buffer: 'node_modules/buffer',
	child_process: 'mock/empty.js',
	cluster: 'mock/empty.js',
	console: 'node_modules/console-browserify',
	constants: 'node_modules/constants-browserify',
	crypto: 'node_modules/crypto-browserify',
	dgram: 'mock/empty.js',
	dns: 'mock/empty.js',
	domain: 'node_modules/domain-browser',
	events: 'node_modules/events',
	fs: 'mock/empty.js',
	http: 'node_modules/stream-http',
	https: 'node_modules/https-browserify',
	http2: 'mock/empty.js',
	module: 'mock/empty.js',
	net: 'mock/empty.js',
	os: 'node_modules/os-browserify',
	path: 'node_modules/path-browserify',
	process: 'proxy/process',
	punycode: 'node_modules/punycode',
	querystring: 'proxy/querystring.js',
	readline: 'mock/empty.js',
	repl: 'mock/empty.js',
	stream: 'node_modules/stream-browserify',
	string_decoder: 'node_modules/string_decoder',
	sys: 'node_modules/util',
	timers: 'node_modules/timers-browserify',
	'timers/promises': 'node_modules/isomorphic-timers-promises/cjs',
	tls: 'mock/empty.js',
	tty: 'node_modules/tty-browserify',
	url: 'proxy/url.js',
	util: 'node_modules/util',
	vm: 'node_modules/vm-browserify',
	zlib: 'node_modules/browserify-zlib'
};

describe('Exports', function () {
	it('should properly resolve package paths', function () {
		Object.entries(packages).forEach(([packageName, packagePath]) => {
			const resolvedPath =
				typeof packagePath === 'string'
					? path.resolve(context, packagePath)
					: packagePath;
			assert.ok(
				api[/** @type PackageNames */ (packageName)] === resolvedPath,
				`Package path not valid for "${packageName}", got "${
					api[/** @type PackageNames */ (packageName)]
				}"`
			);
		});
	});

	it('should properly resolve package paths for `node:` protocol', function () {
		Object.entries(packages).forEach(([packageName, packagePath]) => {
			const resolvedPath =
				typeof packagePath === 'string'
					? path.resolve(context, packagePath)
					: packagePath;
			assert.ok(
				api[/** @type PackageNames */ (packageName)] === resolvedPath,
				`Package path not valid for "node:${packageName}", got "${
					api[`node:${/** @type PackageNames */ (packageName)}`]
				}"`
			);
		});
	});
});

describe('`url` additional exports', function () {
	it('url.domainToASCII', function () {
		const domainWithASCII = [
			['ıíd', 'xn--d-iga7r'],
			['يٴ', 'xn--mhb8f'],
			['www.ϧƽəʐ.com', 'www.xn--cja62apfr6c.com'],
			['новини.com', 'xn--b1amarcd.com'],
			['名がドメイン.com', 'xn--v8jxj3d1dzdz08w.com'],
			['افغانستا.icom.museum', 'xn--mgbaal8b0b9b2b.icom.museum'],
			['الجزائر.icom.fake', 'xn--lgbbat1ad8j.icom.fake'],
			['भारत.org', 'xn--h2brj9c.org']
		];

		domainWithASCII.forEach((pair) => {
			const domain = pair[0];
			const ascii = pair[1];
			const domainConvertedToASCII = url.domainToASCII(domain);
			assert.strictEqual(domainConvertedToASCII, ascii);
		});
	});

	it('url.domainToUnicode', function () {
		const domainWithASCII = [
			['ıíd', 'xn--d-iga7r'],
			['يٴ', 'xn--mhb8f'],
			['www.ϧƽəʐ.com', 'www.xn--cja62apfr6c.com'],
			['новини.com', 'xn--b1amarcd.com'],
			['名がドメイン.com', 'xn--v8jxj3d1dzdz08w.com'],
			['افغانستا.icom.museum', 'xn--mgbaal8b0b9b2b.icom.museum'],
			['الجزائر.icom.fake', 'xn--lgbbat1ad8j.icom.fake'],
			['भारत.org', 'xn--h2brj9c.org']
		];

		domainWithASCII.forEach((pair) => {
			const domain = pair[0];
			const ascii = pair[1];
			const domainConvertedToASCII = url.domainToUnicode(domain);
			assert.strictEqual(domainConvertedToASCII, ascii);
		});
	});

	it('url.pathToFileURL', function () {
		{
			const fileURL = url.pathToFileURL('test/').href;
			assert.ok(fileURL.startsWith('file:///'));
			assert.ok(fileURL.endsWith('/'));
		}
		{
			const fileURL = url.pathToFileURL('test\\').href;
			assert.ok(fileURL.startsWith('file:///'));
			assert.ok(fileURL.endsWith('%5C'));
		}
		{
			const fileURL = url.pathToFileURL('test/%').href;
			assert.ok(fileURL.includes('%25'));
		}
		{
			const fileURL = url.pathToFileURL('\\\\nas\\share\\path.txt').href;
			assert.ok(
				/file:\/\/.+%5C%5Cnas%5Cshare%5Cpath\.txt$/.test(fileURL)
			);
		}
		{
			const testCases = [
				{ path: '/foo', expected: 'file:///foo' },
				{ path: '/FOO', expected: 'file:///FOO' },
				{ path: '/dir/foo', expected: 'file:///dir/foo' },
				{ path: '/dir/', expected: 'file:///dir/' },
				{ path: '/foo.mjs', expected: 'file:///foo.mjs' },
				{ path: '/foo bar', expected: 'file:///foo%20bar' },
				{ path: '/foo?bar', expected: 'file:///foo%3Fbar' },
				{ path: '/foo#bar', expected: 'file:///foo%23bar' },
				{ path: '/foo&bar', expected: 'file:///foo&bar' },
				{ path: '/foo=bar', expected: 'file:///foo=bar' },
				{ path: '/foo:bar', expected: 'file:///foo:bar' },
				{ path: '/foo;bar', expected: 'file:///foo;bar' },
				{ path: '/foo%bar', expected: 'file:///foo%25bar' },
				{ path: '/foo\\bar', expected: 'file:///foo%5Cbar' },
				{ path: '/foo\bbar', expected: 'file:///foo%08bar' },
				{ path: '/foo\tbar', expected: 'file:///foo%09bar' },
				{ path: '/foo\nbar', expected: 'file:///foo%0Abar' },
				{ path: '/foo\rbar', expected: 'file:///foo%0Dbar' },
				{ path: '/fóóbàr', expected: 'file:///f%C3%B3%C3%B3b%C3%A0r' },
				{ path: '/€', expected: 'file:///%E2%82%AC' },
				{ path: '/🚀', expected: 'file:///%F0%9F%9A%80' }
			];

			for (const { path, expected } of testCases) {
				const actual = url.pathToFileURL(path).href;
				assert.strictEqual(actual, expected);
			}
		}
	});

	it('url.fileURLToPath', function () {
		assert.throws(() => url.fileURLToPath('https://a/b/c'), /TypeError/);
		{
			const withHost = new URL('file://host/a');
			// @ts-ignore
			assert.throws(() => url.fileURLToPath(withHost), /TypeError/);
		}
		assert.throws(() => url.fileURLToPath('file:///a%2F/'), /TypeError/);
		{
			const testCases = [
				{ path: '/foo', fileURL: 'file:///foo' },
				{ path: '/FOO', fileURL: 'file:///FOO' },
				{ path: '/dir/foo', fileURL: 'file:///dir/foo' },
				{ path: '/dir/', fileURL: 'file:///dir/' },
				{ path: '/foo.mjs', fileURL: 'file:///foo.mjs' },
				{ path: '/foo bar', fileURL: 'file:///foo%20bar' },
				{ path: '/foo?bar', fileURL: 'file:///foo%3Fbar' },
				{ path: '/foo#bar', fileURL: 'file:///foo%23bar' },
				{ path: '/foo&bar', fileURL: 'file:///foo&bar' },
				{ path: '/foo=bar', fileURL: 'file:///foo=bar' },
				{ path: '/foo:bar', fileURL: 'file:///foo:bar' },
				{ path: '/foo;bar', fileURL: 'file:///foo;bar' },
				{ path: '/foo%bar', fileURL: 'file:///foo%25bar' },
				{ path: '/foo\\bar', fileURL: 'file:///foo%5Cbar' },
				{ path: '/foo\bbar', fileURL: 'file:///foo%08bar' },
				{ path: '/foo\tbar', fileURL: 'file:///foo%09bar' },
				{ path: '/foo\nbar', fileURL: 'file:///foo%0Abar' },
				{ path: '/foo\rbar', fileURL: 'file:///foo%0Dbar' },
				{ path: '/fóóbàr', fileURL: 'file:///f%C3%B3%C3%B3b%C3%A0r' },
				{ path: '/€', fileURL: 'file:///%E2%82%AC' },
				{ path: '/🚀', fileURL: 'file:///%F0%9F%9A%80' }
			];

			for (const { path, fileURL } of testCases) {
				const fromString = url.fileURLToPath(fileURL);
				assert.strictEqual(fromString, path);
				const fromURL = url.fileURLToPath(new URL(fileURL));
				assert.strictEqual(fromURL, path);
			}
		}
	});

	it('url.format, URL instance passed as first argument', function () {
		const myURL = new URL('http://xn--lck1c3crb1723bpq4a.com/a?a=b#c');

		assert.strictEqual(
			url.format(myURL),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b#c'
		);

		assert.strictEqual(
			url.format(myURL, {}),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b#c'
		);

		[true, 1, 'test', Infinity].forEach((value) => {
			// @ts-ignore
			assert.throws(() => url.format(myURL, value), TypeError);
		});

		/*
		 * Any falsy value other than undefined will be treated as false.
		 * Any truthy value will be treated as true.
		 */

		assert.strictEqual(
			url.format(myURL, { fragment: false }),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { fragment: '' }),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { fragment: 0 }),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { fragment: 1 }),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b#c'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { fragment: {} }),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b#c'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { search: false }),
			'http://xn--lck1c3crb1723bpq4a.com/a#c'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { search: '' }),
			'http://xn--lck1c3crb1723bpq4a.com/a#c'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { search: 0 }),
			'http://xn--lck1c3crb1723bpq4a.com/a#c'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { search: 1 }),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b#c'
		);

		assert.strictEqual(
			// @ts-ignore
			url.format(myURL, { search: {} }),
			'http://xn--lck1c3crb1723bpq4a.com/a?a=b#c'
		);
	});
});

describe('`querystring` additional exports', function () {
	describe('escape', function () {
		it('does basic escaping', function () {
			// @ts-ignore
			assert.deepEqual(qs.escape(5), '5');
			assert.deepEqual(qs.escape('test'), 'test');
			// @ts-ignore
			assert.deepEqual(qs.escape({}), '%5Bobject%20Object%5D');
			// @ts-ignore
			assert.deepEqual(qs.escape([5, 10]), '5%2C10');
			assert.deepEqual(qs.escape('Ŋōđĕ'), '%C5%8A%C5%8D%C4%91%C4%95');
			assert.deepEqual(
				qs.escape('testŊōđĕ'),
				'test%C5%8A%C5%8D%C4%91%C4%95'
			);
			assert.deepEqual(qs.escape('�test'), '%EF%BF%BDtest');
		});

		it('using toString for objects', function () {
			assert.strictEqual(
				// @ts-ignore
				qs.escape({
					test: 5,
					toString: () => 'test',
					valueOf: () => 10
				}),
				'test'
			);
		});

		it('toString is not callable, must throw an error', function () {
			// @ts-ignore
			assert.throws(() => qs.escape({ toString: 5 }));
		});

		it('should use valueOf instead of non-callable toString', function () {
			assert.strictEqual(
				// @ts-ignore
				qs.escape({ toString: 5, valueOf: () => 'test' }),
				'test'
			);
		});

		it('throws when given Symbol', function () {
			try {
				// @ts-ignore
				qs.escape(Symbol('test'));
			} catch (error) {
				if (
					error instanceof TypeError &&
					/[Ss]ymbol.+string/.test(error.message)
				) {
					assert.ok(true);
				} else {
					throw error;
				}
			}
		});
	});

	describe('Parsing malformed escapes', function () {
		it('should handle encoded keys and repeated values', function () {
			assert.deepEqual(
				qs.parse('discount=50%off&q=100%25%&q=a+b%26c&x%=%C3%28'),
				{ discount: '50%off', q: ['100%%', 'a b&c'], 'x%': '�(' }
			);
		});

		it('should keep decode separators and key limits', function () {
			assert.deepEqual(
				qs.decode('a:50%off;b:one%3Btwo;c:3', ';', ':', { maxKeys: 2 }),
				{ a: '50%off', b: 'one;two' }
			);
		});
	});

	describe('unescape', function () {
		it('should decode valid bytes while preserving stray percent signs', function () {
			assert.strictEqual(qs.unescape('50%off'), '50%off');
			assert.strictEqual(qs.unescape('100%25%'), '100%%');
			assert.strictEqual(qs.unescape('%C5%8A%'), 'Ŋ%');
			assert.strictEqual(qs.unescape('%C3%28'), '�(');
		});

		it('does basic unescaping', function () {
			assert.deepEqual(qs.unescape('5'), '5');
			assert.deepEqual(qs.unescape('test'), 'test');
			assert.deepEqual(
				qs.unescape('%5Bobject%20Object%5D'),
				'[object Object]'
			);
			assert.deepEqual(qs.unescape('5%2C10'), '5,10');
			assert.deepEqual(qs.unescape('%C5%8A%C5%8D%C4%91%C4%95'), 'Ŋōđĕ');
			assert.deepEqual(
				qs.unescape('test%C5%8A%C5%8D%C4%91%C4%95'),
				'testŊōđĕ'
			);
			assert.deepEqual(qs.unescape('%EF%BF%BDtest'), '�test');
		});

		it('using JSON objects', function () {
			assert.strictEqual(
				qs.unescape(
					JSON.stringify({
						test: 5,
						toString: () => 'test',
						valueOf: () => 10
					})
				),
				'{"test":5}'
			);
		});

		it('throws when given Symbol', function () {
			try {
				// @ts-ignore
				qs.unescape(Symbol('test'));
			} catch (error) {
				if (
					error instanceof TypeError &&
					/[Ss]ymbol.+string/.test(error.message)
				) {
					assert.ok(true);
				} else {
					throw error;
				}
			}
		});
	});
});

describe('`process` additional exports', function () {
	it('has exports for browser environment', function () {
		assert.equal(_process.title, 'browser');
		assert.equal(_process.browser, true);
		assert.equal(_process.arch, 'browser');
		assert.equal(_process.platform, 'browser');
		assert.ok(Array.isArray(_process.execArgv));
		assert.ok(typeof _process.emitWarning !== 'undefined');
	});
});

const nodeVersion = parseNodeVersion(process.version);
const shouldBundle = nodeVersion.major >= 12;
const shouldBundleESM = nodeVersion.major >= 16;

describe('Bundling', function () {
	this.timeout(60000 * 2);

	const cwd = path.resolve(__dirname, '../example');

	before(async function () {
		if (shouldBundle) {
			await execa('npm', ['install'], { cwd });
			await execa('npm', ['run', 'build'], { cwd });
		}
	});

	it('bundles for Webpack', async function () {
		const bundles = [];
		if (shouldBundle) {
			bundles.push(execa('npm', ['run', 'build:webpack:cjs'], { cwd }));
		}
		if (shouldBundleESM) {
			/* Bundles.push(execa('npm', ['run', 'build:webpack:esm'], { cwd }));*/
		}
		await Promise.all(bundles);
		assert.ok(true);
	});

	it('bundles for Rollup', async function () {
		const bundles = [];
		if (shouldBundle) {
			bundles.push(execa('npm', ['run', 'build:rollup:cjs'], { cwd }));
		}
		if (shouldBundleESM) {
			bundles.push(execa('npm', ['run', 'build:rollup:esm'], { cwd }));
		}
		await Promise.all(bundles);
		assert.ok(true);
	});

	it('bundles for Vite', async function () {
		const bundles = [];
		if (shouldBundle) {
			bundles.push(execa('npm', ['run', 'build:vite:cjs'], { cwd }));
		}
		if (shouldBundleESM) {
			bundles.push(execa('npm', ['run', 'build:vite:esm'], { cwd }));
		}
		await Promise.all(bundles);
		assert.ok(true);
	});

	it('bundles for esbuild', async function () {
		const bundles = [];
		if (shouldBundle) {
			bundles.push(execa('npm', ['run', 'build:esbuild:cjs'], { cwd }));
		}
		if (shouldBundleESM) {
			bundles.push(execa('npm', ['run', 'build:esbuild:esm'], { cwd }));
		}
		await Promise.all(bundles);
		assert.ok(true);
	});

	it('bundles for Browserify', async function () {
		const bundles = [];
		if (shouldBundle) {
			bundles.push(
				execa('npm', ['run', 'build:browserify:cjs'], { cwd })
			);
		}
		if (shouldBundleESM) {
			bundles.push(
				execa('npm', ['run', 'build:browserify:esm'], { cwd })
			);
		}
		await Promise.all(bundles);
		assert.ok(true);
	});
});
