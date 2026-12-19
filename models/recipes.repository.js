const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const FILE = path.join(__dirname, '..', 'data', 'recipes.json');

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
  await fs.writeFile(FILE, JSON.stringify(items, null, 2));
}

function findAll() {
  return enqueue(readAll);
}

async function findById(id) {
  const items = await findAll();
  return items.find((item) => item.id === id) || null;
}

function insert(data) {
  return enqueue(async () => {
    const items = await readAll();
    const now = new Date().toISOString();
    const recipe = { id: crypto.randomUUID(), ...data, createdAt: now, updatedAt: now };
    items.push(recipe);
    await writeAll(items);
    return recipe;
  });
}

function update(id, data) {
  return enqueue(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const current = items[index];
    const updated = {
      ...current,
      ...data,
      id: current.id,
      createdAt: current.createdAt,
      updatedAt: new Date().toISOString(),
    };
    items[index] = updated;
    await writeAll(items);
    return updated;
  });
}

function remove(id) {
  return enqueue(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    items.splice(index, 1);
    await writeAll(items);
    return true;
  });
}

module.exports = { findAll, findById, insert, update, remove };