import { getStore } from "@netlify/blobs";
const store = getStore("fan-clash-scores");
export default async (request) => {
  const headers = { "content-type": "application/json", "cache-control": "no-store" };
  try {
    let scores = await store.get("totals", { type: "json" }) || { m: 0, t: 0 };
    if (request.method === "POST") {
      const body = await request.json();
      const team = body.team;
      if (!["m", "t"].includes(team) || body.kind !== "win") {
        return new Response(JSON.stringify({ error: "Only a completed match win can add points." }), { status: 400, headers });
      }
      scores[team] = Number(scores[team] || 0) + 100;
      await store.setJSON("totals", scores);
    }
    return new Response(JSON.stringify({ scores }), { status: 200, headers });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Scoreboard temporarily unavailable" }), { status: 500, headers });
  }
};
