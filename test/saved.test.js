import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../server.js";
import { readFile, writeFile, unlink } from "node:fs/promises";

test("Saved Jobs API works correctly", async () => {
  const savedFile = new URL("../saved.json", import.meta.url);

  let backup;
  try {
    backup = await readFile(savedFile, "utf8");
  } catch {
    backup = null;
  }

  await writeFile(savedFile, "[]");

  const server = createApp();

  await new Promise(resolve => server.listen(0, resolve));

  const port = server.address().port;
  const url = `http://localhost:${port}`;

  try {
    // Save a job
    let response = await fetch(`${url}/api/saved`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "j2" })
    });

    assert.equal(response.status, 200);

    // Check saved jobs
    response = await fetch(`${url}/api/saved`);
    let jobs = await response.json();

    assert.equal(jobs.length, 1);
    assert.equal(jobs[0].id, "j2");

    // Prevent duplicate jobs
    await fetch(`${url}/api/saved`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "j2" })
    });

    response = await fetch(`${url}/api/saved`);
    jobs = await response.json();

    assert.equal(jobs.length, 1);

    // Reject unknown job ID
    response = await fetch(`${url}/api/saved`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId: "unknown" })
    });

    assert.equal(response.status, 404);

    // Remove saved job
    response = await fetch(`${url}/api/saved/j2`, {
      method: "DELETE"
    });

    assert.equal(response.status, 200);

    response = await fetch(`${url}/api/saved`);
    jobs = await response.json();

    assert.equal(jobs.length, 0);

  } finally {
    await new Promise(resolve => server.close(resolve));

    if (backup === null) {
      await unlink(savedFile).catch(() => {});
    } else {
      await writeFile(savedFile, backup);
    }
  }
});