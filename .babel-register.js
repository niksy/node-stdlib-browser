require('@babel/register')({
	presets: [
		[
			'@babel/preset-env',
			{
				modules: 'commonjs',
				loose: true,
				targets: {
					node: 'current'
				}
			}
		]
	],
	plugins: ['babel-plugin-transform-globalthis', 'babel-plugin-istanbul'],
	extensions: ['.js'],
	only: [
		/index\.js$/,
		/proxy/,
		/mock/,
		/test/
	],
	ignore: [/node_modules/],
	sourceType: 'unambiguous',
	cache: false
});
