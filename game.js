// game.js

const db = require('./db');

const game = {
    state: "LOBBY",
    players: {},
    numbers: [],
    interval: null,
    countdownInterval: null
};

/* =======================
   JOIN GAME
======================= */
async function join(socketId, username, name) {

    await db.createUser(username);

    const user = await db.getUser(username);

    const card = generateCard();

    game.players[socketId] = {
        socketId,
        username,
        name,
        card,
        marked: Array.from({ length: 5 }, () => Array(5).fill(false))
    };

    await db.saveCard(username, card);

    return { balance: user.balance, card };
}

/* =======================
   LOBBY START
======================= */
function startLobby(io) {

    game.state = "LOBBY";
    game.players = {};
    game.numbers = [];

    let time = 30;

    game.countdownInterval = setInterval(() => {

        io.emit("countdown", time);
        time--;

        if (time < 0) {
            clearInterval(game.countdownInterval);
            startGame(io);
        }

    }, 1000);
}

/* =======================
   START GAME
======================= */
function startGame(io) {

    game.state = "RUNNING";

   game.interval = setInterval(() => {

    const num = Math.floor(Math.random() * 75) + 1;

    game.numbers.push(num);

    io.emit("newNumber", num);

}, 4000);
}
function mark(socketId, row, col, number, io) {

    const player = game.players[socketId];
    if (!player) return;

    // ❌ only allow during game
    if (game.state !== "RUNNING") return;

    // ❌ number must be already called
    if (!game.numbers.includes(number)) {
        return;
    }

    // ❌ must match card value
    if (player.card[row][col] !== number) {
        return;
    }

    // ✅ mark it
    player.marked[row][col] = true;

    io.to(socketId).emit("markConfirmed", { r: row, c: col });
}
/* =======================
   AUTO MARK
======================= */
function autoMarkAll(number, io) {

    for (let id in game.players) {

        const p = game.players[id];

        for (let r = 0; r < 5; r++) {
            for (let c = 0; c < 5; c++) {

                if (p.card[r][c] === number) {
                    p.marked[r][c] = true;

                    io.to(id).emit("markConfirmed", { r, c });
                }
            }
        }
    }
}

/* =======================
   CHECK WIN
======================= */
function checkWin(m) {

    for (let r = 0; r < 5; r++) {
        if (m[r].every(v => v)) return true;
    }

    for (let c = 0; c < 5; c++) {
        let ok = true;
        for (let r = 0; r < 5; r++) {
            if (!m[r][c]) ok = false;
        }
        if (ok) return true;
    }

    const d1 = [0,1,2,3,4].every(i => m[i][i]);
    const d2 = [0,1,2,3,4].every(i => m[i][4 - i]);

    if (d1 || d2) return true;

    return m[0][0] && m[0][4] && m[4][0] && m[4][4];
}

/* =======================
   CLAIM BINGO
======================= */
async function claimBingo(socketId, io) {

    const player = game.players[socketId];
    if (!player) return;

    if (game.state !== "RUNNING") return;

    const valid = checkWin(player.marked);

    if (!valid) {
        io.to(socketId).emit("invalidBingo");
        return;
    }

    game.state = "FINISHED";

    await db.updateBalance(player.username, 50);

    io.emit("gameWinner", {
        name: player.name,
        card: player.card,
        numbers: game.numbers,
        reward: 50
    });

    clearInterval(game.interval);

    setTimeout(() => {
    startLobby(io);
}, 4000);
}

/* =======================
   CARD GENERATOR
======================= */
function generateCard() {

    function rand(min, max, count) {
        const arr = [];
        while (arr.length < count) {
            const n = Math.floor(Math.random() * (max - min + 1)) + min;
            if (!arr.includes(n)) arr.push(n);
        }
        return arr;
    }

    const B = rand(1, 15, 5);
    const I = rand(16, 30, 5);
    const N = rand(31, 45, 5);
    const G = rand(46, 60, 5);
    const O = rand(61, 75, 5);

    const card = [];

    for (let i = 0; i < 5; i++) {
        card.push([B[i], I[i], N[i], G[i], O[i]]);
    }

    card[2][2] = "FREE";

    return card;
}

module.exports = {
    game,
    join,
    startLobby,
    startGame,
    claimBingo,
    mark
};