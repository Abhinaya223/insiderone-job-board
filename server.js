import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadJobs, searchJobs, findJob } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);
const savedFile = new URL("./saved.json", import.meta.url);

function sendJson(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8"
  });
  res.end(JSON.stringify(body));
}

async function getSaved() {
  try {
    return JSON.parse(await readFile(savedFile, "utf8"));
  } catch {
    return [];
  }
}

async function saveSaved(jobs) {
  await writeFile(savedFile, JSON.stringify(jobs, null, 2));
}

export function createApp() {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");

      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200,
          searchJobs(jobs, url.searchParams.get("q")));
      }

      if (req.method === "GET" && url.pathname === "/api/saved") {
        return sendJson(res, 200, await getSaved());
      }

      if (req.method === "POST" && url.pathname === "/api/saved") {
        let body = "";
        for await (const chunk of req) body += chunk;

        const { jobId } = JSON.parse(body);
        const jobs = await loadJobs();
        const job = findJob(jobs, jobId);

        if (!job) {
          return sendJson(res, 404, { error: "Job not found" });
        }

        const saved = await getSaved();

        if (!saved.some(j => j.id === jobId)) {
          saved.push(job);
          await saveSaved(saved);
        }

        return sendJson(res, 200, saved);
      }

      const match = url.pathname.match(/^\/api\/saved\/([^/]+)$/);

      if (req.method === "DELETE" && match) {
        const jobId = decodeURIComponent(match[1]);
        const saved = await getSaved();
        const updated = saved.filter(j => j.id !== jobId);

        await saveSaved(updated);
        return sendJson(res, 200, updated);
      }

      if (req.method === "GET" &&
          (url.pathname === "/" || url.pathname === "/app.js")) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html")
          ? "text/html"
          : "text/javascript";

        const body = await readFile(
          new URL(`./public/${file}`, import.meta.url)
        );

        res.writeHead(200, {
          "content-type": `${type}; charset=utf-8`
        });
        return res.end(body);
      }

      sendJson(res, 404, { error: "Not found" });

    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

if (process.argv[1] &&
    import.meta.url === pathToFileURL(process.argv[1]).href) {
  createApp().listen(PORT, () =>
    console.log(`Job board on http://localhost:${PORT}`)
  );
}