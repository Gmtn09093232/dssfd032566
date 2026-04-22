const game = require('./game');

module.exports = function(io) {

    io.on("connection", (socket) => {

        console.log("User:", socket.id);

        /* =======================
           JOIN GAME
        ======================= */
        socket.on("joinGame", async ({ username, name }) => {

    const res = await game.join(socket.id, username, name);

    socket.emit("joined", res);

    // ✅ START LOBBY WHEN FIRST PLAYER JOINS
    const count = Object.keys(game.game.players).length;

    if (count === 1 && game.game.state === "LOBBY") {
        game.startLobby(io);
    }
});
         socket.on("mark", ({ row, col, number }) => {
    game.mark(socket.id, row, col, number, io);
});
        /* =======================
           BINGO BUTTON
        ======================= */
        socket.on("bingo", () => {
            game.claimBingo(socket.id, io);
        });

        /* =======================
           START LOBBY (FIRST USER)
        ======================= */
        socket.on("start", () => {

            if (Object.keys(game.game.players || game.players).length === 1) {
                game.startLobby(io);
            }
        });

        /* =======================
           DISCONNECT
        ======================= */
        socket.on("disconnect", () => {
            delete game.game?.players?.[socket.id];
        });

    });
};
