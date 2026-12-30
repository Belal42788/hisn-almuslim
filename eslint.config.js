module.exports = [{
  files: ['www/js/**/*.js', 'tools/**/*.js', 'tests/**/*.js'],
  languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs',
    globals: { DeviceOrientationEvent: 'readonly', self: 'readonly', window: 'readonly', document: 'readonly', localStorage: 'readonly', navigator: 'readonly', console: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly', setInterval: 'readonly', clearInterval: 'readonly', module: 'readonly', require: 'readonly', process: 'readonly', __dirname: 'readonly', Promise: 'readonly', Intl: 'readonly', Date: 'readonly' } },
  rules: { 'no-unused-vars': 'warn', 'no-undef': 'error', 'eqeqeq': 'warn', 'no-redeclare': 'error' }
}];
