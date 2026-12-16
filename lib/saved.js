import { readFile, writeFile } from "node:fs/promises";
import { findJob, loadJobs } from "./jobs.js";

const savedPath = new URL("../saved.json", import.meta.url);

async function readSaved() {
  try {
    return JSON.parse(await readFile(savedPath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function writeSaved(ids) {
  await writeFile(savedPath, JSON.stringify(ids, null, 2));
}

export async function getSavedJobs() {
  const ids = await readSaved();
  const jobs = await loadJobs();
  return ids.map(id => findJob(jobs, id)).filter(Boolean);
}

export async function addSavedJob(id) {
  const jobs = await loadJobs();
  if (!findJob(jobs, id)) return null;

  const ids = await readSaved();
  if (!ids.includes(id)) {
    ids.push(id);
    await writeSaved(ids);
  }
  return findJob(jobs, id);
}

export async function removeSavedJob(id) {
  const ids = await readSaved();
  const updated = ids.filter(savedId => savedId !== id);

  if (updated.length === ids.length) return false;

  await writeSaved(updated);
  return true;
}