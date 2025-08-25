export class GameLogic {
    constructor() {
        this.ROWS = 4;
        this.COLS = 6;
        this.board = Array(this.ROWS).fill().map(() => Array(this.COLS).fill(''));
        this.currentPlayer = 1;
        this.gameOver = false;
        this.winner = null;
        this.onGameStateChange = null;
    }

    resetGame() {
        this.board = Array(this.ROWS).fill().map(() => Array(this.COLS).fill(''));
        this.currentPlayer = 1;
        this.gameOver = false;
        this.winner = null;
        this.notifyStateChange();
    }

    updateFromServer(gameData) {
        if (gameData.row !== undefined && gameData.col !== undefined) {
            this.board[gameData.row][gameData.col] = gameData.piece;
        }
        
        if (gameData.nextPlayer) {
            this.currentPlayer = gameData.nextPlayer;
        }
        
        if (gameData.gameOver) {
            this.gameOver = true;
            this.winner = gameData.winner;
        }
        
        this.notifyStateChange();
    }

    canMakeMove(col, myPlayerNumber) {
        if (this.gameOver) return false;
        if (this.currentPlayer !== myPlayerNumber) return false;
        if (col < 0 || col >= this.COLS) return false;
        
        // Verificar se a coluna tem espaço
        return this.board[0][col] === '';
    }

    getAvailableRow(col) {
        for (let row = this.ROWS - 1; row >= 0; row--) {
            if (this.board[row][col] === '') {
                return row;
            }
        }
        return -1;
    }

    getBoardState() {
        return {
            board: this.board,
            currentPlayer: this.currentPlayer,
            gameOver: this.gameOver,
            winner: this.winner,
            rows: this.ROWS,
            cols: this.COLS
        };
    }

    isGameOver() {
        return this.gameOver;
    }

    getCurrentPlayer() {
        return this.currentPlayer;
    }

    getWinner() {
        return this.winner;
    }

    notifyStateChange() {
        this.onGameStateChange?.(this.getBoardState());
    }

    // Validação local (opcional, servidor é autoridade)
    validateMove(row, col, piece) {
        const sequences = ['OTTO', 'TOOT'];
        const directions = [
            [0, 1],   // horizontal
            [1, 0],   // vertical
            [1, 1],   // diagonal /
            [1, -1]   // diagonal \
        ];

        for (let [dr, dc] of directions) {
            for (let seq of sequences) {
                for (let start = 0; start < seq.length; start++) {
                    let match = true;
                    
                    for (let i = 0; i < seq.length; i++) {
                        const r = row + (i - start) * dr;
                        const c = col + (i - start) * dc;
                        
                        if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS || 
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
        }
        return false;
    }
}