const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'history.json');

let queue = Promise.resolve();

function enqueue(task) {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
}

async function readAll() {
  try {
    const text = await fs.readFile(FILE, 'utf8');
    return JSON.parse(text);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeAll(items) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(items, null, 2));
}

function addEntry(input, result) {
  return enqueue(async () => {
    const items = await readAll();
    const entry = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString(),
    };
    items.push(entry);
    await writeAll(items);
    return entry;
  });
}

function getHistory(limit = 20) {
  return enqueue(async () => {
    const items = await readAll();
    return items.slice(-limit).reverse();
  });
}

function clearHistory() {
  return enqueue(() => writeAll([]));
}

module.exports = { addEntry, getHistory, clearHistory };