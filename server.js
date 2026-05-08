const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static('public'));

// 遊戲狀態大腦：加入隊伍名單與分數
let gameState = { 
    isBuzzerOpen: false, 
    winner: null,
    teams: [],    // 例如: ['A隊', 'B隊']
    scores: {}    // 例如: { 'A隊': 1, 'B隊': 0 }
};

io.on('connection', (socket) => {
    // 1. 新玩家/主控台連線時，同步目前資料
    socket.emit('updateData', gameState);

    // 2. 主控台「設定隊伍」
    socket.on('setTeams', (teamsArray) => {
        gameState.teams = teamsArray;
        gameState.scores = {};
        teamsArray.forEach(t => gameState.scores[t] = 0); // 分數全部歸零
        io.emit('updateData', gameState); // 廣播給所有人更新排行榜與選單
    });

    // 3. 玩家加入
    socket.on('join', (data) => { socket.userData = data; });

    // 4. 重置與倒數
    socket.on('resetBuzzer', () => {
        gameState.winner = null;
        gameState.isBuzzerOpen = false;
        io.emit('countdown');
        setTimeout(() => { gameState.isBuzzerOpen = true; io.emit('openBuzzer'); }, 3200);
    });

    // 5. 搶答判定
    socket.on('buzz', () => {
        if (gameState.isBuzzerOpen && !gameState.winner) {
            gameState.isBuzzerOpen = false;
            gameState.winner = socket.userData;
            io.emit('buzzResult', gameState.winner);
        }
    });

    // 6. 主控台按下「回答成功」：加分
    socket.on('correctAnswer', () => {
        if (gameState.winner) {
            gameState.scores[gameState.winner.team] += 1;
            io.emit('updateData', gameState); // 廣播最新分數
        }
    });
});

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => console.log('遊戲伺服器已啟動：http://localhost:3000'));