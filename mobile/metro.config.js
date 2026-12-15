const http = require('http');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// 개발 중 터널(--tunnel)로 접속할 때 /api 요청을 노트북 web(3000번)으로 넘긴다
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  if (!req.url.startsWith('/api/')) return middleware(req, res, next);
  const proxy = http.request(
    { host: '127.0.0.1', port: 3000, path: req.url, method: req.method, headers: { ...req.headers, host: 'localhost:3000' } },
    (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    },
  );
  proxy.on('error', () => {
    res.statusCode = 502;
    res.end();
  });
  req.pipe(proxy);
};

module.exports = config;
