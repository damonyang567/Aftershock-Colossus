import {stories} from "./stories.js";

// A save contains only the story key and how many letters have been read.
// Replaying a route updates its place in the book without losing an ending.
const key = 'outbreak.letters.v1';

export function validLetter(id, count) {
  return typeof id === 'string' && Object.hasOwn(stories, id) &&
    Number.isInteger(count) && count >= 1 && count <= 3;
}

// Rows are oldest first. Keep the highest prefix if an older device
// recorded the same story twice. Nothing from a save becomes display text.
export function albumRows(rows, book = new Map()) {
  if (Array.isArray(rows)) for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 2) continue;
    const [id, count] = row;
    if (validLetter(id, count)) book.set(id, Math.max(count, book.get(id) || 0));
  }
  return book;
}

// The guide takes one snapshot. A playing session keeps the same book
// even when a write failed or an older profile arrives late.
export function readAlbum(profile, book = new Map()) {
  try {
    albumRows(JSON.parse(profile?.getItem(key)), book);
  } catch {}
  return book;
}

export function letterAlbum(profile) {
  let book = new Map();
  function refresh() {
    // A delayed device read can insert older pages *before* this run's.
    // Start with that order and rescue any unsaved progress from memory.
    const latest = readAlbum(profile);
    for (const [id, count] of book) {
      if (count > (latest.get(id) || 0)) latest.set(id, count);
    }
    book = latest;
  }
  function finishedStories() {
    refresh();
    const finished = new Set();
    for (const [id, count] of book) if (count === 3) finished.add(id);
    return finished;
  }
  function keepLetter(id, count) {
    if (!validLetter(id, count)) return;
    refresh();
    const best = Math.max(count, book.get(id) || 0);
    book.delete(id);
    book.set(id, best);
    try {
      profile.setItem(key, JSON.stringify([...book]));
    } catch {}
  }
  return {finishedStories, keepLetter};
}
