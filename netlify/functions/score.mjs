import { getStore } from "@netlify/blobs";
const store = getStore("fan-clash-scores");
export default async (request) => {
  const headers = { "content-type": "application/json", "access-control-allow-origin": "*", "cache-control": "no-store" };
  try {
    let scores = await store.get("totals", { type: "json" }) || { m: 0, t: 0 };
    if (request.method === "POST") {
      const body = await request.json();
      const team = body.team;
      const points = Math.floor(Number(body.points));
      if (!["m", "t"].includes(team) || !Number.isFinite(points) || points < 1 || points > 500) {
        return new Response(JSON.stringify({ error: "Invalid score update" }), { status: 400, headers });
      }
      scores[team] = Number(scores[team] || 0) + points;
      await store.setJSON("totals", scores);
    }
    return new Response(JSON.stringify({ scores }), { status: 200, headers });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Scoreboard temporarily unavailable" }), { status: 500, headers });
  }
};
