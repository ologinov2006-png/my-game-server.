
const WebSocket = require("ws");

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

const players = new Map();

function broadcast(data, except = null) {
  const message = JSON.stringify(data);

  for (const [id, player] of players) {
    if (player.ws !== except && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(message);
    }
  }
}

wss.on("connection", (ws) => {
  const id = Math.random().toString(36).slice(2, 10);

  const player = {
    id,
    x: 100,
    y: 100,
    name: "Игрок",
    ws
  };

  players.set(id, player);

  ws.send(JSON.stringify({
    type: "welcome",
    id,
    players: [...players.values()].map(({ws, ...p}) => p)
  }));

  broadcast({
    type: "join",
    player: {id, x: player.x, y: player.y, name: player.name}
  }, ws);

  ws.on("message", (raw) => {
    try {
      const data = JSON.parse(raw);

      if (data.type === "move") {
        player.x = Math.max(0, Math.min(10000, Number(data.x) || 0));
        player.y = Math.max(0, Math.min(10000, Number(data.y) || 0));

        broadcast({
          type: "move",
          id,
          x: player.x,
          y: player.y
        }, ws);
      }
    } catch (e) {
      console.log("Invalid message");
    }
  });

  ws.on("close", () => {
    players.delete(id);
    broadcast({type: "leave", id});
  });
});

console.log("Game server started on port " + PORT);
