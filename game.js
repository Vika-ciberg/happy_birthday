const W = 800;
const H = 450;
const START_X = 60;
const START_Y = 300;

kaplay({
  width: W,
  height: H,
  root: document.getElementById("game-container"),
  background: [26, 26, 46],
  texFilter: "nearest",
});

// Спрайты персонажей, врага, портала, сердечка, платформы и фона замка
loadSprite("skin1", "skin_1.png");
loadSprite("skin2", "skin_2.png");
loadSprite("skin3", "skin_3.png");
loadSprite("enemyIcon", "enemy.png");
loadSprite("portalIcon", "portal.png");
loadSprite("heartIcon", "heart.png");
loadSprite("platformIcon", "platform.png");
loadSprite("castleBg", "bg_castle.png");

// Звуки: «ауч» при столкновении и расслабляющая фоновая музыка
loadSound("ouchSound", "ouch.mp3");
loadSound("bgMusic", "chill_bg.mp3");

let bgMusicHandle = null;

setGravity(1650);

// СЦЕНА 1: Выбор персонажа
scene("select", () => {
  add([
    text("Выбери персонажа", { size: 32 }),
    pos(W / 2, 70),
    anchor("center"),
    color(255, 107, 129),
  ]);

  add([
    text("Нажми на персонажа, чтобы начать игру", { size: 18 }),
    pos(W / 2, 115),
    anchor("center"),
    color(200, 200, 220),
  ]);

  const skins = [
    { key: "skin1", label: "Персонаж 1", x: 220 },
    { key: "skin2", label: "Персонаж 2", x: 400 },
    { key: "skin3", label: "Персонаж 3", x: 580 },
  ];

  skins.forEach((item) => {
    const card = add([
      rect(130, 150),
      pos(item.x, 240),
      anchor("center"),
      color(38, 38, 66),
      outline(3, rgb(90, 90, 130)),
      area(),
    ]);

    add([
      sprite(item.key),
      pos(item.x, 225),
      anchor("center"),
      scale(3.2),
    ]);

    add([
      text(item.label, { size: 16 }),
      pos(item.x, 285),
      anchor("center"),
      color(255, 255, 255),
    ]);

    card.onHover(() => {
      card.color = rgb(55, 55, 95);
    });

    card.onHoverEnd(() => {
      card.color = rgb(38, 38, 66);
    });

    card.onClick(() => {
      go("game", item.key);
    });
  });
});

// СЦЕНА 2: Игровой уровень
scene("game", (chosenSkin) => {
  let isPaused = false;
  let heartsCollected = 0;
  let heartItems = [];

  // Запуск фоновой музыки без дублирования при перезапуске сцены
  if (bgMusicHandle) {
    bgMusicHandle.stop();
  }
  bgMusicHandle = play("bgMusic", {
    loop: true,
    volume: 0.22,
  });

  // Фон замка на весь экран
  const bg = add([
    sprite("castleBg"),
    pos(0, 0),
    z(-10),
  ]);

  onLoad(() => {
    if (bg.exists() && bg.width && bg.height) {
      bg.scale = vec2(W / bg.width, H / bg.height);
    }
  });

  // Лёгкое затемнение фона для лучшего контраста
  add([
    rect(W, H),
    pos(0, 0),
    color(15, 15, 28),
    opacity(0.18),
    z(-5),
  ]);

  const player = add([
    sprite(chosenSkin),
    pos(START_X, START_Y),
    scale(2.8),
    area(),
    body(),
    "player",
  ]);

  // Боковые границы уровня
  add([rect(20, H), pos(-20, 0), area(), body({ isStatic: true })]);
  add([rect(20, H), pos(W, 0), area(), body({ isStatic: true })]);

  const SPEED = 300;
  const JUMP_FORCE = 530;

  onKeyDown("left", () => {
    if (!isPaused) {
      player.move(-SPEED, 0);
      player.flipX = true;
    }
  });
  onKeyDown("a", () => {
    if (!isPaused) {
      player.move(-SPEED, 0);
      player.flipX = true;
    }
  });
  onKeyDown("right", () => {
    if (!isPaused) {
      player.move(SPEED, 0);
      player.flipX = false;
    }
  });
  onKeyDown("d", () => {
    if (!isPaused) {
      player.move(SPEED, 0);
      player.flipX = false;
    }
  });

  function jump() {
    if (!isPaused && player.isGrounded()) {
      player.jump(JUMP_FORCE);
    }
  }
  onKeyPress("space", jump);
  onKeyPress("up", jump);
  onKeyPress("w", jump);

  // Кирпичные платформы (102x24)
  const PLAT_W = 102;
  const PLAT_H = 24;

  function addPlatform(x, y, w, h = 24) {
    add([
      sprite("platformIcon"),
      pos(x, y),
      scale(w / PLAT_W, h / PLAT_H),
      area(),
      body({ isStatic: true }),
    ]);
  }

  addPlatform(0, 410, 800, 40);
  addPlatform(140, 326, 155, 24);
  addPlatform(365, 250, 175, 24);
  addPlatform(150, 175, 135, 24);
  addPlatform(580, 165, 180, 24);

  // Лава
  function addPuddle(x, y, w) {
    add([
      rect(w, 8),
      pos(x, y),
      color(255, 71, 87),
      outline(1, rgb(120, 20, 30)),
      area(),
      "hazard",
    ]);
  }
  addPuddle(295, 404, 72);
  addPuddle(535, 404, 75);

  // Патрулирующий враг
  function addPatrolEnemy(x, y, minX, maxX, speed = 85) {
    let dir = 1;
    const enemy = add([
      sprite("enemyIcon"),
      pos(x, y),
      scale(2.8),
      area(),
      "hazard",
    ]);

    enemy.onUpdate(() => {
      if (isPaused) return;
      enemy.move(speed * dir, 0);
      enemy.flipX = dir < 0;
      if (enemy.pos.x >= maxX) dir = -1;
      if (enemy.pos.x <= minX) dir = 1;
    });
  }

  addPatrolEnemy(375, 213, 370, 505, 85);

  const heartCoords = [
    [205, 288],
    [205, 137],
    [440, 212],
    [655, 372],
  ];
  const totalHearts = heartCoords.length;

  add([
    rect(225, 36, { radius: 6 }),
    pos(16, 14),
    color(20, 20, 38),
    opacity(0.8),
    z(10),
  ]);

  const scoreLabel = add([
    text(`Сердечки: 0 / ${totalHearts}`, { size: 18 }),
    pos(26, 23),
    color(255, 255, 255),
    z(11),
  ]);

  function spawnHearts() {
    heartItems.forEach((h) => {
      if (h.exists()) destroy(h);
    });
    heartItems = [];
    heartsCollected = 0;
    scoreLabel.text = `Сердечки: 0 / ${totalHearts}`;

    heartCoords.forEach(([x, y]) => {
      const h = add([
        sprite("heartIcon"),
        pos(x, y),
        scale(2.4),
        area(),
        "heart",
      ]);
      heartItems.push(h);
    });
  }

  spawnHearts();

  // Увеличенный финальный портал
  add([
    sprite("portalIcon"),
    pos(694, 90),
    scale(3.6),
    area(),
    "finish",
  ]);

  function respawnPlayer() {
    player.pos.x = START_X;
    player.pos.y = START_Y;
    shake(5);
    spawnHearts();
  }

  player.onCollide("heart", (heart) => {
    destroy(heart);
    heartsCollected++;
    scoreLabel.text = `Сердечки: ${heartsCollected} / ${totalHearts}`;
  });

  player.onCollide("hazard", () => {
    play("ouchSound", { volume: 0.75 });
    respawnPlayer();
  });

  player.onUpdate(() => {
    if (player.pos.y > H + 40) {
      play("ouchSound", { volume: 0.75 });
      respawnPlayer();
    }
  });

  const winModal = document.getElementById("win-modal");
  const winVideo = document.getElementById("win-video");
  const restartBtn = document.getElementById("restart-btn");

  player.onCollide("finish", () => {
    if (isPaused) return;
    if (heartsCollected >= totalHearts) {
      isPaused = true;
      if (bgMusicHandle) bgMusicHandle.paused = true;
      if (winModal) winModal.style.display = "flex";
      if (winVideo) {
        winVideo.currentTime = 0;
        winVideo.play().catch(() => {});
      }
    } else {
      scoreLabel.text = `Собери все! (${heartsCollected}/${totalHearts})`;
    }
  });

  if (restartBtn) {
    restartBtn.onclick = () => {
      if (winVideo) {
        winVideo.pause();
        winVideo.currentTime = 0;
      }
      if (bgMusicHandle) bgMusicHandle.paused = false;
      if (winModal) winModal.style.display = "none";
      go("select");
    };
  }
});

go("select");