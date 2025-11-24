// public/game.js
// Frontend game con kaboom.js (modificado para pedir nombre al iniciar,
// moverse con WASD y guardar score automáticamente al morir).

import kaboom from "/vendor/kaboom.mjs";


const k = kaboom({
  global: true,
  fullscreen: true,
  scale: 1,
  clearColor: [0, 0, 0, 1],
  root: document.getElementById("game"),
});

// Nombre del jugador (persistido en localStorage)
let playerName = localStorage.getItem("si_player_name") || null;

function askPlayerName() {
  // Pide el nombre hasta que haya uno válido o usa "Player" por defecto
  let name = playerName;
  while (!name || typeof name !== "string" || name.trim().length === 0) {
    name = prompt("Introduce tu nombre de jugador (max 20 chars):", playerName || "Player");
    if (name === null) {
      // Si el usuario cancela, usar nombre por defecto
      name = playerName || "Player";
      break;
    }
    name = name.trim();
    if (name.length > 20) name = name.substring(0, 20);
    if (name.length === 0) name = null;
  }
  playerName = name || "Player";
  localStorage.setItem("si_player_name", playerName);
  return playerName;
}

async function saveScoreToServer(name, score) {
  try {
    const res = await fetch("/api/scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: String(name).substring(0, 20), score: Number(score) }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || !json.success) {
      console.warn("No se pudo guardar la puntuación en el servidor:", json || res.status);
      return { ok: false, response: json || null };
    }
    return { ok: true, response: json };
  } catch (err) {
    console.error("Error de red al guardar score:", err);
    return { ok: false, error: err };
  }
}

// --- Scenes ---

scene("start", () => {
  // Pedir nombre antes de comenzar
  add([
    text("Space Invaders\n\nPresiona Enter para empezar", { size: 28 }),
    pos(width() / 2, height() / 2 - 40),
    origin("center"),
    color(1, 1, 1),
  ]);

  const nameDisplay = add([
    text(`Jugador: ${playerName || "—"}`, { size: 20 }),
    pos(width() / 2, height() / 2 + 20),
    origin("center"),
    color(0.8, 0.8, 0.2),
  ]);

  keyPress("enter", () => {
    askPlayerName();
    go("game");
  });

  // También permitir editar nombre con N
  keyPress("n", () => {
    askPlayerName();
    nameDisplay.text = `Jugador: ${playerName}`;
  });
});

scene("game", () => {
  layers(["bg", "game", "ui"], "game");

  const SPEED = 240;
  const BULLET_SPEED = 480;
  const INVADER_SPEED = 40;
  let invaderDir = 1;
  let score = 0;

  add([
    rect(width(), height()),
    pos(0, 0),
    color(0, 0, 0),
    layer("bg"),
  ]);

  const player = add([
    rect(48, 16),
    pos(width() / 2 - 24, height() - 60),
    color(0.2, 0.8, 1),
    origin("left"),
    area(),
    layer("game"),
    "player",
  ]);

  function spawnInvaders(rows = 4, cols = 8) {
    const gapX = 16;
    const gapY = 12;
    const startX = 60;
    const startY = 60;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        add([
          rect(32, 16),
          pos(startX + c * (32 + gapX), startY + r * (16 + gapY)),
          color(1, 0.5, 0.2),
          area(),
          origin("left"),
          layer("game"),
          "invader",
        ]);
      }
    }
  }

  spawnInvaders();

  const scoreLabel = add([
    text(`Score: ${score}`, { size: 20 }),
    pos(24, 12),
    layer("ui"),
  ]);

  // Movimiento con WASD (A/D para izquierda/derecha). También admitimos flechas.
  keyDown("a", () => {
    player.move(-SPEED, 0);
    if (player.pos.x < 0) player.pos.x = 0;
  });
  keyDown("d", () => {
    player.move(SPEED, 0);
    if (player.pos.x + 48 > width()) player.pos.x = width() - 48;
  });
  keyDown("left", () => {
    player.move(-SPEED, 0);
    if (player.pos.x < 0) player.pos.x = 0;
  });
  keyDown("right", () => {
    player.move(SPEED, 0);
    if (player.pos.x + 48 > width()) player.pos.x = width() - 48;
  });

  function shoot() {
    add([
      rect(6, 12),
      pos(player.pos.x + 21, player.pos.y - 14),
      color(1, 1, 0),
      area(),
      origin("center"),
      layer("game"),
      move(UP, BULLET_SPEED),
      "bullet",
    ]);
  }

  // Disparo con W o Space o Up
  keyPress("w", shoot);
  keyPress("space", shoot);
  keyPress("up", shoot);

  action("invader", (i) => {
    i.move(invaderDir * INVADER_SPEED, 0);
  });

  // Manejar cambio de dirección y bajar cuando un invader choca con bordes
  loop(0.5, () => {
    const invaders = get("invader");
    if (invaders.length === 0) {
      // siguiente nivel
      score += 500;
      scoreLabel.text = `Score: ${score}`;
      spawnInvaders();
      return;
    }
    let atLeft = invaders.some((iv) => iv.pos.x < 10);
    let atRight = invaders.some((iv) => iv.pos.x + 32 > width() - 10);
    if (atLeft || atRight) {
      invaderDir *= -1;
      invaders.forEach((iv) => (iv.pos.y += 24));
    }
  });

  collides("bullet", "invader", (b, inv) => {
    destroy(b);
    destroy(inv);
    score += 100;
    scoreLabel.text = `Score: ${score}`;
  });

  // Si invader colisiona con jugador, se termina la partida
  collides("player", "invader", () => {
    go("gameover", { score });
  });

  // Si algún invader alcanza la línea del jugador, game over
  action("invader", (iv) => {
    if (iv.pos.y + 16 >= player.pos.y) {
      go("gameover", { score });
    }
  });

  // Pausa con P
  keyPress("p", () => {
    debug.paused = !debug.paused;
  });
});

scene("gameover", ({ score }) => {
  // Mostrar mensaje de game over mientras guardamos score
  destroyAll();
  add([
    text(`Game Over\nScore: ${score}\n\nGuardando puntuación...`, { size: 24 }),
    pos(width() / 2, height() / 2 - 20),
    origin("center"),
    layer("ui"),
  ]);

  // Intentar guardar la puntuación (una sola vez)
  (async () => {
    const nameToSend = playerName || askPlayerName();
    const result = await saveScoreToServer(nameToSend, score);
    // Mostrar resultado al jugador brevemente
    if (result.ok) {
      destroyAll();
      add([
        text(`Puntuación guardada!\n\nRedirigiendo al leaderboard...`, { size: 24 }),
        pos(width() / 2, height() / 2 - 20),
        origin("center"),
        layer("ui"),
      ]);
      // Esperar un momento y mostrar leaderboard
      wait(1.2, () => {
        go("leaderboard");
      });
    } else {
      destroyAll();
      add([
        text(`No se pudo guardar la puntuación.\nRevisa tu conexión.\n\nPresiona Enter para ver leaderboard`, { size: 20 }),
        pos(width() / 2, height() / 2 - 20),
        origin("center"),
        layer("ui"),
      ]);
      keyPress("enter", () => go("leaderboard"));
    }
  })();
});

scene("leaderboard", async () => {
  destroyAll();
  add([text("Leaderboard\n\nCargando...", { size: 24 }), pos(width() / 2, 80), origin("center")]);
  try {
    const res = await fetch("/api/scores?limit=10");
    const json = await res.json();
    if (json && json.success) {
      destroyAll();
      add([text("Leaderboard", { size: 36 }), pos(width() / 2, 36), origin("center")]);
      json.data.forEach((row, idx) => {
        add([
          text(`${idx + 1}. ${row.name} — ${row.score}`, { size: 24 }),
          pos(width() / 2, 90 + idx * 28),
          origin("center"),
        ]);
      });
      add([text("Presiona Enter para jugar de nuevo", { size: 18 }), pos(width() / 2, height() - 60), origin("center")]);
      keyPress("enter", () => go("game"));
    } else {
      destroyAll();
      add([text("Error cargando leaderboard", { size: 24 }), pos(width() / 2, 200), origin("center")]);
    }
  } catch (err) {
    console.error(err);
    destroyAll();
    add([text("Error de red al cargar leaderboard", { size: 24 }), pos(width() / 2, 200), origin("center")]);
  }
});

// Al iniciar, ir a la pantalla de inicio que pide el nombre
go("start");