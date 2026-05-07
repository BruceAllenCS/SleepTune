const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const audioDir = path.join(__dirname, 'audio');
const port = Number(process.env.PORT ?? 8787);

const contentTypes = {
  '.ogg': 'audio/ogg',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url ?? '/', `http://${request.headers.host}`);
  if (!requestUrl.pathname.startsWith('/audio/')) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  const fileName = decodeURIComponent(requestUrl.pathname.replace('/audio/', ''));
  const filePath = path.resolve(audioDir, fileName);
  if (!filePath.startsWith(audioDir) || !fs.existsSync(filePath)) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }

  response.writeHead(200, {
    'Content-Type': contentTypes[path.extname(filePath)] ?? 'application/octet-stream',
    'Cache-Control': 'public, max-age=3600',
    'Access-Control-Allow-Origin': '*',
  });
  fs.createReadStream(filePath).pipe(response);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`SleepTune media server listening on http://0.0.0.0:${port}/audio/`);
});
