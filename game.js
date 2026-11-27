
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let player, resources, enemies, keys = {};
let paused = false;
let running = false;
let difficulty = "explorer";
let dayTime = 8;
let day = 1;
let elapsed = 0;
let lastTime = 0;
let lastDamage = 0;
let stage = 0;
let messageTimer = 0;

const stages = [
    {
        name: "THE DESCENT",
        objective: "Survive the plane crash and reach the wreckage.",
        target: 0
    },
    {
        name: "GROUND ZERO",
        objective: "Collect 5 wood and 3 stone.",
        target: 8
    },
    {
        name: "PREDATOR ENCOUNTER",
        objective: "Survive the jaguar encounter for 30 seconds.",
        target: 30
    },
    {
        name: "ADAPT & CRAFT",
        objective: "Collect 5 herbs and craft a medkit.",
        target: 5
    },
    {
        name: "ANCIENT RUINS",
        objective: "Find the ancient temple and activate the exit.",
        target: 1
    }
];

function startGame() {
    difficulty = document.getElementById("difficulty").value;

    document.getElementById("intro").classList.add("hidden");
    document.getElementById("game").classList.remove("hidden");

    player = {
        x: 100,
        y: 300,
        speed: 190,
        health: 100,
        hunger: 100,
        wood: 0,
        stone: 0,
        herbs: 0,
        medkits: 0,
        crafted: false
    };

    resources = [];
    enemies = [];

    stage = 0;
    elapsed = 0;
    day = 1;
    dayTime = 8;
    paused = false;
    running = true;

    spawnWorld();
    updateUI();
    showMessage("The aircraft has crashed. Survive!");

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function spawnWorld() {
    for (let i = 0; i < 40; i++) {
        resources.push({
            x: 30 + Math.random() * 940,
            y: 30 + Math.random() * 540,
            type: ["wood", "stone", "herb"][
                Math.floor(Math.random() * 3)
            ],
            collected: false
        });
    }

    enemies.push({
        x: 800,
        y: 300,
        type: "jaguar",
        speed: 65,
        alive: true
    });

    enemies.push({
        x: 650,
        y: 100,
        type: "snake",
        speed: 35,
        alive: true
    });
}

function gameLoop(timestamp) {
    if (!running) return;

    let dt = Math.min((timestamp - lastTime) / 1000, 0.05);
    lastTime = timestamp;

    if (!paused) {
        update(dt);
        draw();
    }

    requestAnimationFrame(gameLoop);
}

function update(dt) {
    elapsed += dt;
    dayTime += dt * 0.08;

    if (dayTime >= 24) {
        dayTime = 0;
        day++;
    }

    player.hunger -= dt * 0.22;

    if (player.hunger <= 0) {
        player.hunger = 0;
        player.health -= dt * 2;
    }

    movePlayer(dt);
    updateEnemies(dt);
    updateMission();

    if (messageTimer > 0) messageTimer -= dt;

    if (player.health <= 0) {
        endGame();
    }

    updateUI();
}

function movePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy--;
    if (keys["s"] || keys["arrowdown"]) dy++;
    if (keys["a"] || keys["arrowleft"]) dx--;
    if (keys["d"] || keys["arrowright"]) dx++;

    let length = Math.hypot(dx, dy);

    if (length > 0) {
        dx /= length;
        dy /= length;

        player.x += dx * player.speed * dt;
        player.y += dy * player.speed * dt;
    }

    player.x = Math.max(15, Math.min(985, player.x));
    player.y = Math.max(15, Math.min(585, player.y));
}

function updateEnemies(dt) {
    enemies.forEach(enemy => {
        if (!enemy.alive) return;

        let dx = player.x - enemy.x;
        let dy = player.y - enemy.y;
        let distance = Math.hypot(dx, dy);

        let detection = enemy.type === "jaguar" ? 260 : 100;

        if (distance < detection && distance > 0) {
            enemy.x += dx / distance * enemy.speed * dt;
            enemy.y += dy / distance * enemy.speed * dt;
        }

        if (distance < 24 && performance.now() - lastDamage > 1100) {
            let damage = enemy.type === "jaguar" ? 12 : 6;

            if (difficulty === "survivor") damage *= 1.4;
            if (difficulty === "pathfinder") damage *= 1.8;

            player.health -= damage;
            lastDamage = performance.now();
            showMessage("DANGER! A predator attacked you!");
        }
    });
}

function collectResource() {
    let nearest = null;
    let nearestDistance = 55;

    resources.forEach(resource => {
        if (resource.collected) return;

        let d = Math.hypot(
            player.x - resource.x,
            player.y - resource.y
        );

        if (d < nearestDistance) {
            nearest = resource;
            nearestDistance = d;
        }
    });

    if (nearest) {
        nearest.collected = true;
        player[nearest.type]++;
        showMessage("Collected: " + nearest.type.toUpperCase());
        updateUI();
    } else if (stage === 4) {
        let templeDistance = Math.hypot(
            player.x - 900,
            player.y - 80
        );

        if (templeDistance < 75) {
            stage = 5;
            showMessage("THE EXIT IS ACTIVATED! YOU ESCAPED!");
            updateUI();
        }
    } else {
        showMessage("No resources nearby.");
    }
}

function craftItem() {
    if (player.herbs >= 3 && player.wood >= 2) {
        player.herbs -= 3;
        player.wood -= 2;
        player.medkits++;
        player.crafted = true;

        showMessage("MEDKIT CRAFTED!");
        updateUI();
    } else {
        showMessage("Need 3 herbs and 2 wood.");
    }
}

function useMedkit() {
    if (player.medkits > 0 && player.health < 100) {
        player.medkits--;
        player.health = Math.min(100, player.health + 35);
        showMessage("Medical treatment successful.");
        updateUI();
    } else {
        showMessage("No medkit available or health is full.");
    }
}

function updateMission() {
    if (stage === 0) {
        if (player.x > 230) {
            stage = 1;
            showMessage("You reached the crash site.");
        }
    }

    if (stage === 1) {
        if (player.wood >= 5 && player.stone >= 3) {
            stage = 2;
            showMessage("Resources secured. A jaguar is approaching!");
        }
    }

    if (stage === 2 && elapsed > 30) {
        stage = 3;
        showMessage("Predator survived. Adapt to the jungle!");
    }

    if (stage === 3) {
        if (player.herbs >= 5 && player.crafted) {
            stage = 4;
            showMessage("Crafting complete. Ancient ruins discovered!");
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Jungle ground
    ctx.fillStyle = "#234b29";
    ctx.fillRect(0, 0, 1000, 600);

    // Grass and vegetation
    for (let i = 0; i < 90; i++) {
        let x = (i * 137) % 1000;
        let y = (i * 83) % 600;

        ctx.fillStyle = i % 2 ? "#315e32" : "#1b3b24";
        ctx.beginPath();
        ctx.arc(x, y, 9 + i % 8, 0, Math.PI * 2);
        ctx.fill();
    }

    // River
    ctx.fillStyle = "#246d82";
    ctx.beginPath();
    ctx.moveTo(0, 480);
    ctx.quadraticCurveTo(300, 390, 560, 490);
    ctx.quadraticCurveTo(780, 550, 1000, 430);
    ctx.lineTo(1000, 600);
    ctx.lineTo(0, 600);
    ctx.fill();

    // Plane wreckage
    if (stage < 2) {
        ctx.fillStyle = "#737d78";
        ctx.fillRect(170, 250, 100, 35);
        ctx.fillStyle = "#b1b9a9";
        ctx.fillRect(205, 225, 25, 90);
        ctx.fillStyle = "#e5a13d";
        ctx.fillRect(170, 255, 15, 20);
    }

    // Resources
    resources.forEach(resource => {
        if (resource.collected) return;

        ctx.font = "19px Arial";

        let icon = {
            wood: "🪵",
            stone: "🪨",
            herb: "🌿"
        };

        ctx.fillText(icon[resource.type], resource.x, resource.y);
    });

    // Ancient temple
    if (stage >= 4) {
        ctx.fillStyle = "#9b9872";
        ctx.fillRect(860, 45, 100, 65);
        ctx.fillStyle = "#d4c18a";
        ctx.fillRect(885, 60, 50, 50);
        ctx.fillStyle = "#e9df9c";
        ctx.font = "18px Arial";
        ctx.fillText("ANCIENT EXIT", 850, 35);
    }

    // Enemies
    enemies.forEach(enemy => {
        if (!enemy.alive) return;

        ctx.font = "30px Arial";
        ctx.fillText(
            enemy.type === "jaguar" ? "🐆" : "🐍",
            enemy.x - 12,
            enemy.y + 10
        );
    });

    // Player
    ctx.font = "32px Arial";
    ctx.fillText("🧑", player.x - 14, player.y + 12);

    // Day/night overlay
    let darkness = 0;

    if (dayTime >= 19 || dayTime < 5) {
        darkness = 0.55;
    } else if (dayTime >= 17) {
        darkness = (dayTime - 17) * 0.15;
    }

    if (darkness > 0) {
        ctx.fillStyle = `rgba(0, 5, 25, ${darkness})`;
        ctx.fillRect(0, 0, 1000, 600);
    }

    // Mission completion
    if (stage === 5) {
        ctx.fillStyle = "rgba(0,0,0,0.7)";
        ctx.fillRect(0, 0, 1000, 600);

        ctx.textAlign = "center";
        ctx.fillStyle = "#e9d68e";
        ctx.font = "40px Arial";
        ctx.fillText("SURVIVAL PROTOCOL COMPLETE", 500, 270);

        ctx.font = "20px Arial";
        ctx.fillText("YOU CONQUERED THE AMAZON", 500, 320);
        ctx.textAlign = "left";
    }
}

function updateUI() {
    document.getElementById("health").textContent =
        Math.max(0, Math.floor(player.health));

    document.getElementById("hunger").textContent =
        Math.floor(player.hunger);

    document.getElementById("wood").textContent = player.wood;
    document.getElementById("stone").textContent = player.stone;
    document.getElementById("herbs").textContent =
        player.herbs + " | Medkits: " + player.medkits;

    document.getElementById("mode").textContent = difficulty;

    document.getElementById("level").textContent =
        stage < 5 ? "MISSION: " + stages[stage].name : "MISSION COMPLETE";

    document.getElementById("objective").textContent =
        stage < 5 ? stages[stage].objective : "You escaped the Amazon!";

    let hours = Math.floor(dayTime);
    document.getElementById("clock").textContent =
        `DAY ${day} | ${String(hours).padStart(2, "0")}:00`;
}

function showMessage(text) {
    document.getElementById("message").textContent = text;
    messageTimer = 4;
}

function togglePause() {
    paused = !paused;
    showMessage(paused ? "GAME PAUSED" : "GAME RESUMED");
}

function saveGame() {
    if (!player) return;

    localStorage.setItem("amazonSave", JSON.stringify({
        player,
        stage,
        day,
        dayTime,
        elapsed,
        difficulty
    }));

    showMessage("GAME SAVED!");
}

function endGame() {
    running = false;

    let message = difficulty === "pathfinder"
        ? "Permadeath activated. Your journey has ended."
        : "The jungle has claimed another survivor.";

    document.getElementById("deathMessage").textContent = message;
    document.getElementById("gameOver").classList.remove("hidden");
}

// Keyboard controls
document.addEventListener("keydown", event => {
    let key = event.key.toLowerCase();

    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "]
        .includes(key)) {
        event.preventDefault();
    }

    keys[key] = true;

    if (key === "e" && running && !paused) {
        collectResource();
    }

    if (key === "c" && running && !paused) {
        craftItem();
    }

    if (key === "escape" && running) {
        togglePause();
    }
});

document.addEventListener("keyup", event => {
    keys[event.key.toLowerCase()] = false;
});
