const fs = require('fs');
const file = "./users.json";

if (!fs.existsSync(file)) {
    fs.writeFileSync(file, "[]");
}

function load() {
    return JSON.parse(fs.readFileSync(file));
}

function save(data) {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

async function createUser(username) {
    let users = load();

    if (!users.find(u => u.username === username)) {
        users.push({ username, balance: 0 });
        save(users);
    }
}

async function getUser(username) {
    let users = load();
    return users.find(u => u.username === username);
}

async function updateBalance(username, amount) {
    let users = load();

    let u = users.find(x => x.username === username);
    if (u) u.balance += amount;

    save(users);
}

async function saveCard(username, card) {
    let users = load();

    let u = users.find(x => x.username === username);
    if (u) u.card = card;

    save(users);
}

module.exports = {
    createUser,
    getUser,
    updateBalance,
    saveCard
};