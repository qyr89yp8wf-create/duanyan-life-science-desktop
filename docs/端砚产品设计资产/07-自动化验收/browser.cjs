const path = require('node:path');
module.exports = require(require.resolve('playwright', {paths: [__dirname, path.resolve(__dirname, '../../desktop v2')]}));
