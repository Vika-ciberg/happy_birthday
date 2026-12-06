const W = 800;
const H = 450;
const START_X = 60;
const START_Y = 300;

kaplay({
  width: W,
  height: H,
  background: [26, 26, 46],
  texFilter: "nearest",
});

loadSprite("skinClassic", "skin_1.png");
loadSprite("skinMint", "skin_2.png");
loadSprite("skinCustom", "skin_3.png");

const heartSvg = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="26" height="24" viewBox="0 0 26 24">
  <path d="M13 22 C13 22 2 14.5 2 7.5 C2 4 4.8 1.5 8 1.5 C10.2 1.5 12 2.8 13 4.5 C14 2.8 15.8 1.5 18 1.5 C21.2 1.5 24 4 24 7.5 C24 14.5 13 22 13 22 Z" fill="#ff4757"/>
</svg>`)}`;

const enemySvg = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="30" height="24" viewBox="0 0 30 24">
  <path d="M2 22 L6 8 L11 15 L15 4 L19 15 L24 8 L28 22 Z" fill="#ffa502"/>
  <circle cx="11" cy="17" r="2" fill="#1a1a2e"/>
  <circle cx="19" cy="17" r="2" fill="#1a1a2e"/>
</svg>`)}`;

loadSprite("heartIcon", heartSvg);
loadSprite("enemyIcon", enemySvg);

setGravity(1600);

let selectedSkin = "skinClassic";
let isPaused = true;
let heartsCollected = 0;
let heartItems = [];

const player = add([
  sprite(selectedSkin),
  pos(START_X, START_Y),
  scale(4),
  area(),
  body(),
  "player"
]);

add([rect(20, H), pos(-20, 0), area(), body({ isStatic: true })]);
add([rect(20, H), pos(W, 0), area(), body({ isStatic: true })]);

const SPEED = 320;
const JUMP_FORCE = 620;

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

function addPlatform(x, y, w, h = 18) {
  add([
    rect(w, h, { radius: 6 }),
    pos(x, y),
    color(78, 78, 110),
    area(),
    body({ isStatic: true }),
  ]);
}

addPlatform(0, 410, 800, 40);
addPlatform(140, 325, 150);
addPlatform(360, 250, 170);
addPlatform(150, 175, 130);
addPlatform(580, 165, 180);

function addPuddle(x, y, w) {
  add([
    rect(w, 10, { radius: 4 }),
    pos(x, y),
    color(255, 71, 87),
    area(),
    "hazard"
  ]);
}
addPuddle(270, 404, 110);
addPuddle(510, 404, 120);

function addPatrolEnemy(x, y, minX, maxX, speed = 90) {
  let dir = 1;
  const enemy = add([
    sprite("enemyIcon"),
    pos(x, y),
    area(),
    "hazard"
  ]);

  enemy.onUpdate(() => {
    if (isPaused) return;
    enemy.move(speed * dir, 0);
    if (enemy.pos.x >= maxX) dir = -1;
    if (enemy.pos.x <= minX) dir = 1;
  });
}

addPatrolEnemy(370, 226, 365, 495, 95);

const heartCoords = [
  [200, 290],
  [200, 140],
  [435, 215],
  [650, 375],
];
const totalHearts = heartCoords.length;

const scoreLabel = add([
  text(`Сердечка: 0 / ${totalHearts}`, { size: 20 }),
  pos(24, 20),
  color(255, 255, 255)
]);

function spawnHearts() {
  heartItems.forEach((h) => {
    if (h.exists()) destroy(h);
  });
  heartItems = [];
  heartsCollected = 0;
  scoreLabel.text = `Сердечка: 0 / ${totalHearts}`;

  heartCoords.forEach(([x, y]) => {
    const h = add([
      sprite("heartIcon"),
      pos(x, y),
      area(),
      "heart"
    ]);
    heartItems.push(h);
  });
}

spawnHearts();

add([
  rect(36, 54, { radius: 10 }),
  pos(705, 111),
  color(46, 213, 115),
  area(),
  "finish"
]);

function respawnPlayer() {
  player.pos.x = START_X;
  player.pos.y = START_Y;
  shake(6);
  spawnHearts();
}

player.onCollide("heart", (heart) => {
  destroy(heart);
  heartsCollected++;
  scoreLabel.text = `Сердечка: ${heartsCollected} / ${totalHearts}`;
});

player.onCollide("hazard", () => {
  respawnPlayer();
});

player.onUpdate(() => {
  if (player.pos.y > H + 40) {
    respawnPlayer();
  }
});

const skinModal = document.getElementById("skin-modal");
const startBtn = document.getElementById("start-btn");
const skinCards = document.querySelectorAll(".skin-card");

if (skinModal) {
  skinModal.style.display = "flex";
}

skinCards.forEach((card) => {
  card.addEventListener("click", () => {
    skinCards.forEach((c) => c.classList.remove("selected"));
    card.classList.add("selected");
    selectedSkin = card.dataset.skin;
    player.sprite = selectedSkin;
  });
});

if (startBtn) {
  startBtn.addEventListener("click", () => {
    player.sprite = selectedSkin;
    if (skinModal) {
      skinModal.style.display = "none";
      skinModal.classList.remove("active-modal");
    }
    isPaused = false;
    const canvas = document.querySelector("canvas");
    if (canvas) canvas.focus();
  });
}

const winModal = document.getElementById("win-modal");
const restartBtn = document.getElementById("restart-btn");

player.onCollide("finish", () => {
  if (isPaused) return;
  if (heartsCollected >= totalHearts) {
    isPaused = true;
    if (winModal) {
      winModal.style.display = "flex";
      winModal.classList.add("active-modal");
    }
  } else {
    scoreLabel.text = `Збери всі сердечка! (${heartsCollected}/${totalHearts})`;
  }
});

if (restartBtn) {
  restartBtn.addEventListener("click", () => {
    if (winModal) {
      winModal.style.display = "none";
      winModal.classList.remove("active-modal");
    }
    if (skinModal) {
      skinModal.style.display = "flex";
      skinModal.classList.add("active-modal");
    }
    isPaused = true;
    respawnPlayer();
  });
}