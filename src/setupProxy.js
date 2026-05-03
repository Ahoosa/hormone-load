const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  // Proxy Open Food Facts API requests
  app.use(
    '/off-api',
    createProxyMiddleware({
      target: 'https://world.openfoodfacts.org',
      changeOrigin: true,
      pathRewrite: { '^/off-api': '' },
      headers: {
        'User-Agent': 'ToxAware/1.0 (toxaware-app@users.local)',
      },
    })
  );

  // Proxy modern Elasticsearch search (bypasses legacy search.pl entirely)
  app.use(
    '/off-search',
    createProxyMiddleware({
      target: 'https://search.openfoodfacts.org',
      changeOrigin: true,
      pathRewrite: { '^/off-search': '' },
      headers: {
        'User-Agent': 'ToxAware/1.0 (toxaware-app@users.local)',
      },
    })
  );

  // Proxy Open Beauty Facts API requests
  app.use(
    '/obf-api',
    createProxyMiddleware({
      target: 'https://world.openbeautyfacts.org',
      changeOrigin: true,
      pathRewrite: { '^/obf-api': '' },
      headers: {
        'User-Agent': 'ToxAware/1.0 (toxaware-app@users.local)',
      },
    })
  );
};
