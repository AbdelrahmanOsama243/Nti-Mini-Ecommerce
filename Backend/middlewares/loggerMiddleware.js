const loggerMiddleware = (req, res, next) => {
  const start = Date.now();
  const { method, originalUrl, query, body, headers } = req;

  const maskedHeaders = { ...headers };
  if (maskedHeaders.authorization) {
    maskedHeaders.authorization = `Bearer ${maskedHeaders.authorization.split(' ')[1]?.slice(0, 10)}...`;
  }

  console.log(`[REQUEST] ${method} ${originalUrl}`);
  console.log('[REQUEST HEADERS]', JSON.stringify(maskedHeaders, null, 2));
  console.log('[REQUEST QUERY]', JSON.stringify(query, null, 2));
  console.log('[REQUEST BODY]', JSON.stringify(body, null, 2));

  const originalJson = res.json.bind(res);
  const originalSend = res.send.bind(res);

  res.json = function (data) {
    const duration = Date.now() - start;
    console.log(`[RESPONSE] ${method} ${originalUrl} -> ${res.statusCode} (${duration}ms)`);
    console.log('[RESPONSE BODY]', JSON.stringify(data, null, 2));
    return originalJson(data);
  };

  res.send = function (data) {
    const duration = Date.now() - start;
    console.log(`[RESPONSE] ${method} ${originalUrl} -> ${res.statusCode} (${duration}ms)`);
    console.log('[RESPONSE BODY]', String(data));
    return originalSend(data);
  };

  next();
};

module.exports = loggerMiddleware;
