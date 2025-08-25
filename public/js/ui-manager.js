export class UIManager {
    constructor() {
        this.selectedPiece = '';
        this.elements = {};
        this.onPieceSelected = null;
        this.onCellClicked = null;
        this.onResetClicked = null;
        this.onRulesToggled = null;
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.createBoard();
    }

    cacheElements() {
        this.elements = {
            gameStatus: document.getElementById('gameStatus'),
            playerTurn: document.getElementById('playerTurn'),
            pieceSelector: document.getElementById('pieceSelector'),
            pieceO: document.getElementById('pieceO'),
            pieceT: document.getElementById('pieceT'),
            board: document.getElementById('board'),
            winnerMessage: document.getElementById('winnerMessage'),
            rules: document.getElementById('rules'),
            player1Count: document.getElementById('player1Count'),
            player2Count: document.getElementById('player2Count'),
            messageContent: document.getElementById('messageContent')
        };
    }

    bindEvents() {
        this.elements.pieceO?.addEventListener('click', () => this.selectPiece('O'));
        this.elements.pieceT?.addEventListener('click', () => this.selectPiece('T'));
        
        // Eventos delegados para resetGame e toggleRules são tratados globalmente
        window.resetGame = () => this.onResetClicked?.();
        window.toggleRules = () => this.toggleRules();
    }

    createBoard() {
        if (!this.elements.board) return;
        
        this.elements.board.innerHTML = '';
        
        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 6; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                cell.addEventListener('click', () => this.handleCellClick(col));
                this.elements.board.appendChild(cell);
            }
        }
    }

    selectPiece(piece) {
        // Limpar seleções anteriores (sem zerar selectedPiece)
        this.elements.pieceO?.classList.remove('selected');
        this.elements.pieceT?.classList.remove('selected');
        
        // Definir nova seleção
        this.selectedPiece = piece;
        const pieceElement = piece === 'O' ? this.elements.pieceO : this.elements.pieceT;
        pieceElement?.classList.add('selected');
        
        this.updatePlayerTurnText();
        this.onPieceSelected?.(piece);
    }

    updatePlayerTurnText() {
        if (!this.elements.playerTurn) return;
        
        if (this.selectedPiece) {
            this.elements.playerTurn.textContent = `Sua vez - Peça: ${this.selectedPiece}`;
        } else {
            this.elements.playerTurn.textContent = 'Sua vez - Escolha sua peça';
        }
    }

    clearPieceSelection() {
        this.selectedPiece = '';
        this.elements.pieceO?.classList.remove('selected');
        this.elements.pieceT?.classList.remove('selected');
    }

    handleCellClick(col) {
        if (!this.selectedPiece) return;
        this.onCellClicked?.(col, this.selectedPiece);
    }

    updateStatus(message) {
        if (this.elements.gameStatus) {
            this.elements.gameStatus.textContent = message;
        }
    }

    updatePlayerTurn(currentPlayer, myPlayerNumber, gameOver) {
        if (!this.elements.playerTurn) return;
        
        if (gameOver) {
            return;
        }
        
        if (currentPlayer === myPlayerNumber) {
            this.showPieceSelector();
            this.updatePlayerTurnText();
        } else {
            this.elements.playerTurn.textContent = `Vez do Jogador ${currentPlayer}`;
            this.hidePieceSelector();
        }
    }

    showPieceSelector() {
        if (this.elements.pieceSelector) {
            this.elements.pieceSelector.style.display = 'block';
        }
    }

    hidePieceSelector() {
        if (this.elements.pieceSelector) {
            this.elements.pieceSelector.style.display = 'none';
        }
    }

    updateCell(row, col, piece, player) {
        const cell = this.elements.board?.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cell) {
            cell.textContent = piece;
            cell.classList.add(`player${player}`);
        }
    }

    showWinner(winner) {
        if (winner === null) {
            if (this.elements.winnerMessage) {
                this.elements.winnerMessage.textContent = 'Empate!';
            }
            this.showMessage('Jogo terminou em empate!');
        } else {
            if (this.elements.winnerMessage) {
                this.elements.winnerMessage.textContent = `Jogador ${winner} venceu!`;
            }
            this.showMessage(`Jogador ${winner} venceu o jogo!`);
        }
        this.hidePieceSelector();
    }

    showMessage(message) {
        if (this.elements.messageContent) {
            this.elements.messageContent.textContent = message;
        }
    }

    updatePiecesCount(piecesRemaining) {
        if (this.elements.player1Count) {
            this.elements.player1Count.textContent = `${piecesRemaining[0]} peças restantes`;
        }
        if (this.elements.player2Count) {
            this.elements.player2Count.textContent = `${piecesRemaining[1]} peças restantes`;
        }
    }

    clearWinnerMessage() {
        if (this.elements.winnerMessage) {
            this.elements.winnerMessage.textContent = '';
        }
    }

    resetBoard() {
        if (!this.elements.board) return;
        
        const cells = this.elements.board.querySelectorAll('.cell');
        cells.forEach(cell => {
            cell.textContent = '';
            cell.classList.remove('player1', 'player2', 'winning');
        });
        
        this.clearPieceSelection();
        this.clearWinnerMessage();
        this.showPieceSelector();
    }

    toggleRules() {
        if (this.elements.rules) {
            const isVisible = this.elements.rules.style.display !== 'none';
            this.elements.rules.style.display = isVisible ? 'none' : 'block';
        }
        this.onRulesToggled?.();
    }

    highlightWinningCells(cells) {
        cells.forEach(([row, col]) => {
            const cell = this.elements.board?.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            if (cell) {
                cell.classList.add('winning');
            }
        });
    }

    getSelectedPiece() {
        return this.selectedPiece;
    }

    disableInteraction() {
        this.hidePieceSelector();
        if (this.elements.board) {
            this.elements.board.style.pointerEvents = 'none';
        }
    }

    enableInteraction() {
        if (this.elements.board) {
            this.elements.board.style.pointerEvents = 'auto';
        }
    }
}