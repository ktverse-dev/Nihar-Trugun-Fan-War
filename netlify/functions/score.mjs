import { getStore } from "@netlify/blobs";

const store = getStore("fan-clash-scores");
let writeQueue = Promise.resolve();

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store, no-cache, must-revalidate",
    "pragma": "no-cache"
  }
});

async function readScores() {
  const saved = await store.get("totals", { type: "json" });
  return {
    m: Math.max(0, Number(saved?.m) || 0),
    t: Math.max(0, Number(saved?.t) || 0)
  };
}

export default async (request) => {
  if (request.method === "GET") {
    try {
      return json({ scores: await readScores() });
    } catch (error) {
      console.error("Fan board read failed:", error);
      return json({ error: "Fan board is temporarily unavailable." }, 503);
    }
  }

  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: "Invalid JSON request." }, 400); }

  if (!["m", "t"].includes(body?.team) || body?.kind !== "slice" || Number(body?.points) !== 10) {
    return json({ error: "Invalid score update." }, 400);
  }

  // Serialize rapid writes handled by this warm function instance.
  let result;
  const write = async () => {
    const scores = await readScores();
    scores[body.team] += 10;
    await store.setJSON("totals", scores);
    result = scores;
  };
  const operation = writeQueue.then(write, write);
  writeQueue = operation.catch(() => {});
  try {
    await operation;
    return json({ scores: result });
  } catch (error) {
    console.error("Fan board update failed:", error);
    return json({ error: "Could not save this slice. Please retry." }, 503);
  }
};
