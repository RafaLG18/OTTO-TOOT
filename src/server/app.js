const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Servir arquivos estáticos
app.use(express.static(path.join(__dirname, '../../public')));

// Armazenar jogos ativos
const games = new Map();
const players = new Map();

class OttoTootGame {
    constructor(gameId) {
        this.gameId = gameId;
        this.board = Array(4).fill().map(() => Array(6).fill(''));
        this.players = [];
        this.currentPlayer = 0;
        this.gameOver = false;
        this.winner = null;
        this.piecesRemaining = [12, 12]; // 12 peças para cada jogador
    }

    addPlayer(ws, playerId) {
        if (this.players.length < 2) {
            this.players.push({ ws, playerId, playerNumber: this.players.length + 1 });
            return true;
        }
        return false;
    }

    removePlayer(playerId) {
        this.players = this.players.filter(p => p.playerId !== playerId);
    }

    makeMove(playerId, col, piece) {
        const playerIndex = this.players.findIndex(p => p.playerId === playerId);
        
        if (playerIndex !== this.currentPlayer || this.gameOver) {
            return { success: false, message: 'Não é sua vez' };
        }

        // Verificar se o jogador tem peças restantes
        if (this.piecesRemaining[playerIndex] <= 0) {
            return { success: false, message: 'Você não tem mais peças' };
        }

        // Encontrar linha disponível
        for (let row = 3; row >= 0; row--) {
            if (this.board[row][col] === '') {
                this.board[row][col] = piece;
                this.piecesRemaining[playerIndex]--;
                
                const isWin = this.checkWin(row, col);
                const isBoardFull = this.isBoardFull();
                const isGameOver = isWin || isBoardFull || this.allPiecesUsed();
                
                if (isGameOver) {
                    this.gameOver = true;
                    if (isWin) {
                        this.winner = playerIndex + 1;
                    } else {
                        this.winner = null; // Empate
                    }
                }
                
                this.currentPlayer = this.currentPlayer === 0 ? 1 : 0;
                return { 
                    success: true, 
                    row, 
                    col, 
                    piece, 
                    player: playerIndex + 1,
                    gameOver: this.gameOver,
                    winner: this.winner,
                    nextPlayer: this.currentPlayer + 1,
                    piecesRemaining: [...this.piecesRemaining]
                };
            }
        }
        
        return { success: false, message: 'Coluna cheia' };
    }

    isBoardFull() {
        return this.board[0].every(cell => cell !== '');
    }

    allPiecesUsed() {
        return this.piecesRemaining[0] === 0 && this.piecesRemaining[1] === 0;
    }

    checkWin(row, col) {
        const directions = [
            [0, 1],   // horizontal
            [1, 0],   // vertical
            [1, 1],   // diagonal /
            [1, -1]   // diagonal \
        ];

        for (let [dr, dc] of directions) {
            if (this.checkDirection(row, col, dr, dc)) {
                return true;
            }
        }
        return false;
    }

    checkDirection(row, col, dr, dc) {
        const sequences = ['OTTO', 'TOOT'];
        
        for (let seq of sequences) {
            for (let start = 0; start < seq.length; start++) {
                let match = true;
                
                for (let i = 0; i < seq.length; i++) {
                    const r = row + (i - start) * dr;
                    const c = col + (i - start) * dc;
                    
                    if (r < 0 || r >= 4 || c < 0 || c >= 6 || 
                        this.board[r][c] !== seq[i]) {
                        match = false;
                        break;
                    }
                }
                
                if (match) {
                    return true;
                }
            }
        }
        return false;
    }

    broadcastToPlayers(message) {
        this.players.forEach(player => {
            if (player.ws.readyState === WebSocket.OPEN) {
                player.ws.send(JSON.stringify(message));
            }
        });
    }
}

wss.on('connection', (ws) => {
    console.log('Nova conexão WebSocket');
    
    ws.on('message', (data) => {
        try {
            const message = JSON.parse(data);
            
            switch (message.type) {
                case 'join_game':
                    handleJoinGame(ws, message);
                    break;
                    
                case 'make_move':
                    handleMakeMove(ws, message);
                    break;
                    
                case 'reset_game':
                    handleResetGame(ws, message);
                    break;
            }
        } catch (error) {
            console.error('Erro ao processar mensagem:', error);
        }
    });
    
    ws.on('close', () => {
        console.log('Conexão WebSocket fechada');
        handleDisconnect(ws);
    });
});

function handleJoinGame(ws, message) {
    const { gameId, playerId } = message;
    
    let game = games.get(gameId);
    if (!game) {
        game = new OttoTootGame(gameId);
        games.set(gameId, game);
    }
    
    if (game.addPlayer(ws, playerId)) {
        players.set(ws, { gameId, playerId });
        
        ws.send(JSON.stringify({
            type: 'joined_game',
            gameId,
            playerNumber: game.players.length,
            currentPlayer: game.currentPlayer + 1,
            piecesRemaining: [...game.piecesRemaining]
        }));
        
        if (game.players.length === 2) {
            game.broadcastToPlayers({
                type: 'game_ready',
                currentPlayer: game.currentPlayer + 1,
                piecesRemaining: [...game.piecesRemaining]
            });
        }
    } else {
        ws.send(JSON.stringify({
            type: 'error',
            message: 'Jogo lotado'
        }));
    }
}

function handleMakeMove(ws, message) {
    const playerInfo = players.get(ws);
    if (!playerInfo) return;
    
    const game = games.get(playerInfo.gameId);
    if (!game) return;
    
    const result = game.makeMove(playerInfo.playerId, message.col, message.piece);
    
    if (result.success) {
        game.broadcastToPlayers({
            type: 'move_made',
            ...result
        });
    } else {
        ws.send(JSON.stringify({
            type: 'error',
            message: result.message
        }));
    }
}

function handleResetGame(ws, message) {
    const playerInfo = players.get(ws);
    if (!playerInfo) return;
    
    const game = games.get(playerInfo.gameId);
    if (!game) return;
    
    // Reset do jogo
    game.board = Array(4).fill().map(() => Array(6).fill(''));
    game.currentPlayer = 0;
    game.gameOver = false;
    game.winner = null;
    game.piecesRemaining = [12, 12];
    
    game.broadcastToPlayers({
        type: 'game_reset',
        currentPlayer: 1,
        piecesRemaining: [...game.piecesRemaining]
    });
}

function handleDisconnect(ws) {
    const playerInfo = players.get(ws);
    if (playerInfo) {
        const game = games.get(playerInfo.gameId);
        if (game) {
            game.removePlayer(playerInfo.playerId);
            if (game.players.length === 0) {
                games.delete(playerInfo.gameId);
            } else {
                game.broadcastToPlayers({
                    type: 'player_disconnected'
                });
            }
        }
        players.delete(ws);
    }
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
    console.log(`Acesse: http://localhost:${PORT}/otto-toot-multiplayer.html`);
});