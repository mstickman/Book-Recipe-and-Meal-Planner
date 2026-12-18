const http = require('node:http');
const { calculate } = require('./lib/calculator');
const { validate } = require('./lib/validate');
const { addEntry, getHistory, clearHistory } = require('./lib/storage');
const fs = require('node:fs/promises');
const path = require('node:path');
const { sendHtml, sendJson, sendNoContent, parseQuery, readBody } = require('./lib/http-utils');
const { formPage, resultPage, aboutPage } = require('./lib/views');

const PORT = process.env.PORT || 3000;

async function apiCalculate(req, res, url) {
  const check = validate(parseQuery(url));
  if (!check.ok) {
    return sendJson(res, 400, { error: 'ValidationError', details: check.errors });
  }
  const { input, result } = calculate(check.values);
  const entry = await addEntry(input, result);
  sendJson(res, 200, { input, result, calculatedAt: entry.createdAt });
}

async function apiHistoryGet(req, res, url) {
  const raw = url.searchParams.get('limit');
  let limit = 20;
  if (raw !== null) {
    limit = Number(raw);
    if (!/^\d+$/.test(raw) || limit < 1 || limit > 100) {
      return sendJson(res, 400, {
        error: 'ValidationError',
        details: { limit: 'Limit must be a whole number between 1 and 100' },
      });
    }
  }
  sendJson(res, 200, await getHistory(limit));
}

async function apiHistoryDelete(req, res) {
  await clearHistory();
  sendNoContent(res);
}

async function getForm(req, res) {
  sendHtml(res, 200, await formPage());
}

async function getAbout(req, res) {
  sendHtml(res, 200, await aboutPage());
}

async function getStyle(req, res) {
  const css = await fs.readFile(path.join(__dirname, 'public', 'style.css'));
  res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
  res.end(css);
}

async function postCalculate(req, res) {
  const body = await readBody(req);
  const raw = Object.fromEntries(new URLSearchParams(body));
  const check = validate(raw);
  if (!check.ok) {
    return sendHtml(res, 400, await formPage(raw, check.errors));
  }
  const { input, result } = calculate(check.values);
  await addEntry(input, result);
  const history = await getHistory(10);
  sendHtml(res, 200, await resultPage(input, result, history));
}

const routes = new Map();
routes.set('GET /api/calculate', apiCalculate);
routes.set('GET /api/history', apiHistoryGet);
routes.set('DELETE /api/history', apiHistoryDelete);
routes.set('GET /', getForm);
routes.set('GET /style.css', getStyle);
routes.set('POST /calculate', postCalculate);
routes.set('GET /about', getAbout);

function sendError(res, url, status, message, headers = {}) {
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(status, { ...headers, 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: message }));
  } else {
    res.writeHead(status, { ...headers, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><meta charset="utf-8"><title>${status}</title><h1>${status} ${message}</h1><a href="/">Home</a>`);
  }
}

async function route(req, res, url) {
  const handler = routes.get(`${req.method} ${url.pathname}`);
  if (handler) {
    return handler(req, res, url);
  }

  const allowed = [...routes.keys()]
    .filter((key) => key.split(' ')[1] === url.pathname)
    .map((key) => key.split(' ')[0]);

  if (allowed.length > 0) {
    return sendError(res, url, 405, 'Method Not Allowed', { Allow: allowed.join(', ') });
  }
  sendError(res, url, 404, 'Not Found');
}

const server = http.createServer(async (req, res) => {
  const start = performance.now();
  const logPath = req.url.split('?')[0];

  res.on('finish', () => {
    const ms = (performance.now() - start).toFixed(1);
    console.log(`${new Date().toISOString()} ${req.method} ${logPath} ${res.statusCode} ${ms}ms`);
  });

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
    await route(req, res, url);
  } catch (err) {
    console.error(err);
    if (res.headersSent) {
      if (!res.writableEnded) res.end();
      return;
    }
    const target = url || new URL('http://localhost/');
    if (err.status === 413) {
      sendError(res, target, 413, 'Payload Too Large');
    } else {
      sendError(res, target, 500, 'Internal Server Error');
    }
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});