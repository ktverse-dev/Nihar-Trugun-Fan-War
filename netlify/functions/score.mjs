import { getStore } from "@netlify/blobs";
const store = getStore("fan-clash-scores");

export default async (request) => {
  const headers = { "content-type": "application/json", "cache-control": "no-store" };
  try {
    const scores = await store.get("totals", { type: "json" }) || { m: 0, t: 0 };
    const players = await store.get("players", { type: "json" }) || {};
    if (request.method === "POST") {
      const body = await request.json();
      const team = body.team;
      const points = Number(body.points);
      const playerId = String(body.playerId || "");
      if (!["m", "t"].includes(team) || body.kind !== "slice" || points !== 10 ||
          !/^FAN-[A-Z0-9]{6}$/.test(playerId)) {
        return new Response(JSON.stringify({ error: "Invalid score update." }), { status: 400, headers });
      }
      scores[team] = Number(scores[team] || 0) + 10;
      const player = players[playerId] || { id: playerId, team, points: 0, slices: 0 };
      player.team = team;
      player.points = Number(player.points || 0) + 10;
      player.slices = Number(player.slices || 0) + 1;
      players[playerId] = player;
      await store.setJSON("totals", scores);
      await store.setJSON("players", players);
    }
    const leaderboard = Object.values(players)
      .sort((a, b) => b.points - a.points || a.id.localeCompare(b.id))
      .slice(0, 10)
      .map(({ id, team, points, slices }) => ({ id, team, points, slices }));
    return new Response(JSON.stringify({ scores, leaderboard }), { status: 200, headers });
  } catch (error) {
    return new Response(JSON.stringify({ error: "Scoreboard temporarily unavailable" }), { status: 500, headers });
  }
};