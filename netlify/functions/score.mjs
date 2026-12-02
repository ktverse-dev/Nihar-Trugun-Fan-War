import { getStore } from "@netlify/blobs";

const store = getStore("fan-clash-scores");

export default async (request) => {
  const headers = { "content-type": "application/json", "cache-control": "no-store" };
  try {
    const scores = await store.get("totals", { type: "json" }) || { m: 0, t: 0 };
    if (request.method === "POST") {
      const body = await request.json();
      const team = body.team;
      const points = Number(body.points);
      if (!["m", "t"].includes(team) || body.kind !== "slice" || points !== 10) {
        return new Response(JSON.stringify({ error: "Invalid score update." }), { status: 400, headers });
      }
      scores[team] = Number(scores[team] || 0) + 10;
      await store.setJSON("totals", scores);
    } else if (request.method !== "GET") {
      return new Response(JSON.stringify({ error: "Method not allowed." }), { status: 405, headers });
    }
    return new Response(JSON.stringify({ scores }), { status: 200, headers });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Scoreboard temporarily unavailable" }), { status: 500, headers });
  }
};
