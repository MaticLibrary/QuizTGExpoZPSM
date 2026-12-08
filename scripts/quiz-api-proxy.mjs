import http from 'node:http';
import https from 'node:https';

const PORT = 3001;
const API_HOST = 'tgryl.pl';

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  });
  response.end(JSON.stringify(body));
}

const server = http.createServer((request, response) => {
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    });
    response.end();
    return;
  }

  if (request.method !== 'GET' && request.method !== 'POST') {
    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  const chunks = [];
  request.on('data', (chunk) => chunks.push(chunk));
  request.on('end', () => {
    const path = request.url ?? '/';
    if (!path.startsWith('/quiz/')) {
      sendJson(response, 404, { error: 'Unknown API path' });
      return;
    }

    const body = Buffer.concat(chunks);
    const headers = {
      'Content-Type': request.headers['content-type'] ?? 'application/json',
      Accept: 'application/json',
    };
    if (body.length > 0) {
      headers['Content-Length'] = String(body.length);
    }

    const upstream = https.request(
      {
        hostname: API_HOST,
        port: 443,
        path,
        method: request.method,
        headers,
      },
      (upstreamResponse) => {
        const headers = {
          'Content-Type': upstreamResponse.headers['content-type'] ?? 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        };

        response.writeHead(upstreamResponse.statusCode ?? 502, headers);
        upstreamResponse.pipe(response);
      }
    );

    upstream.on('error', (error) => {
      console.error('Quiz API proxy error:', error.message);
      sendJson(response, 502, { error: 'Quiz API unavailable' });
    });

    if (body.length > 0) upstream.write(body);
    upstream.end();
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Quiz API proxy listening on http://127.0.0.1:${PORT}`);
});
