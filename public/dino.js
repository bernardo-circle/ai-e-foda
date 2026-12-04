const canvas = document.querySelector("#dino-canvas");
const ctx = canvas.getContext("2d");
const scoreLabel = document.querySelector("#score");
const message = document.querySelector("#game-message");
const startButton = document.querySelector("#game-start");
const gameSection = document.querySelector("#games");
const adminTools = document.querySelector("#admin-tools");
const invincibleToggle = document.querySelector("#invincible");
const adminMode = new URLSearchParams(location.search).get("admin") === "1" &&
  ["localhost", "127.0.0.1", "::1"].includes(location.hostname);

let running = false;
let shown = false;
let frame = 0;
let score = 0;
let speed = 5;
let stumbleY = 0;
let velocity = 0;
let obstacles = [];
let lastTime = 0;
let raboGaloIntroduced = false;
let runNumber = 0;
let patrickIntroduced = false;
let nightIntroduced = false;

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const box = canvas.getBoundingClientRect();
  canvas.width = Math.round(box.width * ratio);
  canvas.height = Math.round(box.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  if (!running) draw();
}

function penguinMark(x, y, scale = 1, color = "#fffaf0") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  for (const [px, py, size] of [[-4, 0, 1], [4, 1.4, .82]]) {
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 3.4 * size, 5.2 * size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py - 2, 2.6 * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1265ad";
    ctx.beginPath();
    ctx.ellipse(px, py + 4, 1.35 * size, 3.2 * size, -.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
  }
  ctx.restore();
}

function drawPatrick(x, floor) {
  ctx.save();
  ctx.translate(x + 30, floor - 25);
  ctx.lineJoin = "round";
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#a74349";
  ctx.fillStyle = "#ef8c91";
  ctx.beginPath();
  ctx.moveTo(0, -48); ctx.lineTo(9, -18); ctx.lineTo(37, -30);
  ctx.quadraticCurveTo(41, -29, 36, -21); ctx.lineTo(15, -4);
  ctx.lineTo(25, 25); ctx.quadraticCurveTo(26, 31, 20, 28);
  ctx.lineTo(0, 13); ctx.lineTo(-20, 28);
  ctx.quadraticCurveTo(-26, 31, -24, 24); ctx.lineTo(-15, -4);
  ctx.lineTo(-37, -21); ctx.quadraticCurveTo(-42, -29, -35, -30);
  ctx.lineTo(-9, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Shorts verde-limão e pequenas flores roxas, como na referência.
  ctx.fillStyle = "#a7c542";
  ctx.beginPath(); ctx.moveTo(-19, 3); ctx.lineTo(19, 3); ctx.lineTo(24, 25);
  ctx.quadraticCurveTo(12, 29, 3, 24); ctx.lineTo(0, 20); ctx.lineTo(-5, 25);
  ctx.quadraticCurveTo(-14, 29, -23, 24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#8a55ae";
  ctx.beginPath(); ctx.ellipse(-1, 13, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-7, 13, 2, 0, Math.PI * 2); ctx.arc(-1, 10, 2, 0, Math.PI * 2);
  ctx.arc(5, 13, 2, 0, Math.PI * 2); ctx.arc(-1, 16, 2, 0, Math.PI * 2); ctx.fill();
  // Olhos arregalados, sobrancelhas e sorriso.
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.ellipse(-5, -23, 6, 8, -.12, 0, Math.PI * 2);
  ctx.ellipse(8, -22, 6, 8, .12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#192555";
  ctx.beginPath(); ctx.arc(-4, -22, 2, 0, Math.PI * 2); ctx.arc(9, -21, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#713b38"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, -33); ctx.lineTo(-3, -36); ctx.moveTo(5, -36); ctx.lineTo(12, -33);
  ctx.moveTo(-9, -10); ctx.quadraticCurveTo(1, 2, 12, -10); ctx.stroke();
  ctx.restore();
}

function draw() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  ctx.clearRect(0, 0, width, height);
  const night = score >= 1000;
  ctx.fillStyle = night ? "#111a36" : "#f1ead9";
  ctx.fillRect(0, 0, width, height);
  const floor = height - 34;
  if (night) {
    ctx.fillStyle = "#f5f0d7";
    for (const [sx, sy, radius] of [[32, 28, 1], [width * .34, 55, 1.4], [width * .67, 24, 1], [width - 34, 62, 1.2]])
      { ctx.beginPath(); ctx.arc(sx, sy, radius, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.strokeStyle = night ? "#d7d5e8" : "#192555";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, floor); ctx.lineTo(width, floor); ctx.stroke();
  // Um boneco de palito tentando manter o equilíbrio enquanto corre.
  const stumble = Math.sin(frame * .19) * .22;
  ctx.save();
  ctx.translate(74, floor + stumbleY);
  ctx.rotate(stumble + (stumbleY < 0 ? -.12 : 0));
  ctx.strokeStyle = "#192555";
  ctx.fillStyle = "#ac3827";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, -39, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(1, -11); ctx.stroke();
  const swing = Math.sin(frame * .28) * .6;
  ctx.beginPath();
  ctx.moveTo(0, -26); ctx.lineTo(-12 + swing * 5, -20 + Math.cos(frame * .28) * 4);
  ctx.moveTo(0, -26); ctx.lineTo(11 - swing * 5, -19 - Math.cos(frame * .28) * 5);
  ctx.moveTo(1, -11); ctx.lineTo(-8 + swing * 7, -1);
  ctx.moveTo(1, -11); ctx.lineTo(9 - swing * 7, -1);
  ctx.stroke();
  ctx.restore();
  for (const obstacle of obstacles) {
    ctx.save();
    if (obstacle.type === "rabo-galo") {
      ctx.translate(obstacle.x + 15, obstacle.y);
      // Copinho de vidro com Rabo de Galo âmbar e uma casquinha de limão.
      ctx.fillStyle = "rgba(255,255,255,.24)";
      ctx.strokeStyle = "rgba(255,255,255,.92)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -13); ctx.lineTo(12, -13); ctx.lineTo(8, 13);
      ctx.quadraticCurveTo(0, 16, -8, 13); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#8b451d";
      ctx.beginPath();
      ctx.moveTo(-10, -3); ctx.lineTo(10, -3); ctx.lineTo(7, 11);
      ctx.quadraticCurveTo(0, 13, -7, 11); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,221,151,.78)";
      ctx.fillRect(-9, -2, 18, 2);
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -13, 12, 3, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "#7dba35";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(-10, -23, -3, -25); ctx.stroke();
      ctx.restore();
      continue;
    } else if (obstacle.type === "patrick") {
      drawPatrick(obstacle.x, floor);
      ctx.restore();
      continue;
    } else if (obstacle.type === "crate") {
      const x = obstacle.x, y = floor - 39;
      ctx.fillStyle = "#1452ad";
      ctx.strokeStyle = "#0c347d"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, 58, 37, 3); ctx.fill(); ctx.stroke();
      // Nervuras moldadas na lateral do caixote.
      ctx.strokeStyle = "#3975ca"; ctx.lineWidth = 1;
      for (const yy of [y + 3, y + 6, y + 31, y + 34]) {
        ctx.beginPath(); ctx.moveTo(x + 2, yy); ctx.lineTo(x + 56, yy); ctx.stroke();
      }
      // Alça recortada no centro, com o fundo aparecendo através dela.
      ctx.fillStyle = "#092a63";
      ctx.beginPath(); ctx.roundRect(x + 20, y + 8, 18, 8, 2); ctx.fill();
      ctx.strokeStyle = "#3975ca"; ctx.lineWidth = 1;
      ctx.strokeRect(x + 21, y + 9, 16, 6);
      // Marca em arco e o emblema oval, inspirados no caixote de referência.
      ctx.save();
      ctx.translate(x + 29, y + 24);
      ctx.fillStyle = "#f5f0d7";
      ctx.font = "bold 7px Georgia,serif";
      ctx.textAlign = "center";
      ctx.fillText("ANTARCTICA", 0, 0);
      ctx.font = "bold 5px Georgia,serif";
      ctx.fillText("P I L S E N", -1, 8);
      ctx.beginPath(); ctx.ellipse(21, 1, 4, 8, 0, 0, Math.PI * 2); ctx.fill();
      penguinMark(21, -2, .53, "#1452ad");
      ctx.restore();
    } else {
      ctx.translate(obstacle.x + 14, obstacle.y);
      ctx.rotate(obstacle.angle);
      // Garrafa de vidro âmbar deitada, com gargalo, tampa dourada e rótulo clássico.
      ctx.fillStyle = "#54200f";
      ctx.beginPath(); ctx.roundRect(-17, -8, 34, 16, 6); ctx.fill();
      ctx.fillStyle = "#87350f";
      ctx.beginPath(); ctx.roundRect(-12, -6.5, 25, 13, 5); ctx.fill();
      ctx.fillStyle = "#69270e";
      ctx.beginPath(); ctx.moveTo(-16, -5); ctx.lineTo(-22, -3); ctx.lineTo(-22, 3);
      ctx.lineTo(-16, 5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d5a52d";
      ctx.fillRect(-24, -3.5, 3, 7);
      ctx.fillStyle = "#f0d34f";
      ctx.fillRect(-24, -3.5, 3, 1);
      ctx.fillStyle = "#f6e7a8";
      ctx.strokeStyle = "#21559a"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(-7, -6, 18, 12, 1); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#d53224";
      ctx.fillRect(-6, -5, 16, 3);
      ctx.fillStyle = "#fff4d2";
      ctx.font = "bold 2.7px Georgia,serif"; ctx.textAlign = "center";
      ctx.fillText("ANTARCTICA", 2, -2.8);
      ctx.fillStyle = "#3775bd";
      ctx.font = "italic 2.3px Georgia,serif";
      ctx.fillText("Cerveja", 0, .3);
      ctx.fillStyle = "#c52b23";
      ctx.font = "bold 4.2px Georgia,serif";
      ctx.fillText("ORIGINAL", .5, 4.7);
      penguinMark(8, 2, .3, "#1452ad");
      ctx.restore();
      continue;
    }
    ctx.restore();
  }
}

function updateMilestones() {
  if (score >= 1000 && !nightIntroduced) {
    message.textContent = "A noite chegou!";
    nightIntroduced = true;
  } else if (score >= 500 && !patrickIntroduced) {
    message.textContent = "O Patrick Estrela já tá doidão!";
    patrickIntroduced = true;
  }
}

function endGame() {
  running = false;
  message.textContent = adminMode ? "Fim do teste — pontuação não salva." : "Salvando sua pontuação…";
  startButton.textContent = "Jogar de novo";
  startButton.hidden = false;
  if (!adminMode) {
    const endedRun = runNumber;
    message.textContent = "Salvando sua pontuação…";
    window.dispatchEvent(new CustomEvent("game:score", {
      detail: {
        score: Math.floor(score),
        onSaved: result => {
          if (runNumber === endedRun && !running)
            message.textContent = result.isRecord
              ? `Novo hiscore: ${result.best}!`
              : `Corrida salva · seu hiscore: ${result.best}`;
        },
        onError: () => {
          if (runNumber === endedRun && !running) message.textContent = "Não salvou. Confira a conexão e jogue de novo.";
        },
      },
    }));
  }
  draw();
}

function tick(time) {
  if (!running) return;
  const delta = Math.min((time - (lastTime || time)) / 16.67, 2);
  lastTime = time;
  frame += delta;
  score += delta * .12;
  speed = 5 + Math.min(score / 120, 5);
  updateMilestones();
  const height = canvas.clientHeight, floor = height - 34;
  if (stumbleY < 0 || velocity < 0) {
    stumbleY += velocity * delta;
    velocity += .62 * delta;
    if (stumbleY >= 0) { stumbleY = 0; velocity = 0; }
  }
  const lastObstacle = obstacles.at(-1);
  if (Math.random() < .018 * delta && (!lastObstacle || lastObstacle.x < canvas.clientWidth - 180)) {
    const type = score >= 500 && Math.random() < .2
        ? "patrick"
        : score >= 200 && Math.random() < .28
          ? "rabo-galo"
          : Math.random() < .58 ? "crate" : "bottle";
    const floor = canvas.clientHeight - 34;
    if (type === "patrick") {
      obstacles.push({ type, x: canvas.clientWidth + 10, width: 60 });
    } else if (type === "rabo-galo") {
      obstacles.push({ type, x: canvas.clientWidth + 10, y: floor - 66, phase: Math.random() * Math.PI * 2, width: 30 });
      if (!raboGaloIntroduced) {
        message.textContent = "Rabo de Galo na pista — pula ou passa por baixo!";
        raboGaloIntroduced = true;
      }
    } else {
      obstacles.push(type === "crate"
        ? { type, x: canvas.clientWidth + 10, width: 58 }
        : { type, x: canvas.clientWidth + 10, y: floor - 42 - Math.random() * 50, width: 48, angle: Math.random() * .8 - .4 });
    }
  }
  obstacles = obstacles.filter(o => o.x > -40);
  for (const obstacle of obstacles) {
    obstacle.x -= speed * delta;
    if (obstacle.type === "bottle") obstacle.angle += .08 * delta;
    if (obstacle.type === "rabo-galo")
      obstacle.y = floor - 66 + Math.sin(frame * .055 + obstacle.phase) * 22;
    const runner = { left: 60, right: 88, top: floor - 45 + stumbleY, bottom: floor + stumbleY };
    const hazard = obstacle.type === "crate"
      ? { left: obstacle.x, right: obstacle.x + 58, top: floor - 40, bottom: floor }
      : obstacle.type === "patrick"
        ? { left: obstacle.x + 4, right: obstacle.x + 56, top: floor - 75, bottom: floor }
      : obstacle.type === "rabo-galo"
        ? { left: obstacle.x + 3, right: obstacle.x + 27, top: obstacle.y - 13, bottom: obstacle.y + 15 }
        : { left: obstacle.x - 10, right: obstacle.x + 38, top: obstacle.y - 10, bottom: obstacle.y + 10 };
    if (!(adminMode && invincibleToggle.checked) &&
        runner.left < hazard.right && runner.right > hazard.left && runner.top < hazard.bottom && runner.bottom > hazard.top) {
      endGame(); return;
    }
  }
  scoreLabel.textContent = String(Math.floor(score)).padStart(5, "0");
  draw();
  requestAnimationFrame(tick);
}

function jump() {
  if (!shown) return;
  if (!running) {
    startGame();
    return;
  }
  if (stumbleY === 0) velocity = -11.5;
}

function startGame() {
  if (!shown) return;
  running = true; runNumber++; score = 0; speed = 5; stumbleY = 0; velocity = 0; frame = 0;
  obstacles = []; lastTime = 0; raboGaloIntroduced = false; patrickIntroduced = false; nightIntroduced = false;
  scoreLabel.textContent = "00000";
  message.textContent = "O Pelé já tá trazendo as primeiras!";
  startButton.hidden = true;
  requestAnimationFrame(tick);
}

startButton.addEventListener("click", startGame);
canvas.addEventListener("pointerdown", jump);
window.addEventListener("keydown", e => {
  if ((e.code === "Space" || e.code === "ArrowUp") && shown) {
    e.preventDefault();
    jump();
  }
});
window.addEventListener("dino:show", () => {
  shown = true;
  if (adminMode) adminTools.hidden = false;
  requestAnimationFrame(resize);
});
adminTools.querySelectorAll("[data-test-score]").forEach(button => button.addEventListener("click", () => {
  if (!running) startGame();
  score = Number(button.dataset.testScore);
  updateMilestones();
  const x = canvas.clientWidth + 10;
  if (score < 1000) obstacles.push({ type: "patrick", x, width: 60 });
  scoreLabel.textContent = String(Math.floor(score)).padStart(5, "0");
  draw();
}));
document.querySelectorAll("[data-home]").forEach(button => button.addEventListener("click", () => {
  if (gameSection && !gameSection.hidden) {
    running = false;
    shown = false;
    startButton.hidden = false;
    startButton.textContent = "Começar";
    message.textContent = "Pronto pra gelar?";
    scoreLabel.textContent = "00000";
  }
}));
window.addEventListener("resize", resize);
resize();
