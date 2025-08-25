import { WebSocketClient } from './websocket-client.js';
import { GameLogic } from './game-logic.js';
import { UIManager } from './ui-manager.js';

export class GameController {
    constructor() {
        this.wsClient = new WebSocketClient();
        this.gameLogic = new GameLogic();
        this.uiManager = new UIManager();
        
        this.setupEventListeners();
    }

    init() {
        this.uiManager.init();
        this.wsClient.connect();
        this.uiManager.updateStatus('Conectando...');
    }

    setupEventListeners() {
        this.wsClient.onConnectionChange = (status) => {
            this.handleConnectionChange(status);
        };

        this.wsClient.onMessage = (message) => {
            this.handleServerMessage(message);
        };

        this.gameLogic.onGameStateChange = (gameState) => {
            this.handleGameStateChange(gameState);
        };

        this.uiManager.onPieceSelected = (piece) => {
            this.handlePieceSelection(piece);
        };

        this.uiManager.onCellClicked = (col, piece) => {
            this.handleCellClick(col, piece);
        };

        this.uiManager.onResetClicked = () => {
            this.handleResetGame();
        };

    }

    handleConnectionChange(status) {
        switch (status) {
            case 'connected':
                this.uiManager.updateStatus('Conectado! Aguardando outro jogador...');
                break;
            case 'disconnected':
                this.uiManager.updateStatus('Conexão perdida. Tentando reconectar...');
                this.uiManager.disableInteraction();
                break;
            case 'error':
                this.uiManager.updateStatus('Erro de conexão');
                this.uiManager.disableInteraction();
                break;
        }
    }

    handleServerMessage(message) {
        switch (message.type) {
            case 'joined_game':
                this.handleJoinedGame(message);
                break;
                
            case 'game_ready':
                this.handleGameReady(message);
                break;
                
            case 'move_made':
                this.handleMoveMade(message);
                break;
                
            case 'game_reset':
                this.handleGameReset(message);
                break;
                
            case 'player_disconnected':
                this.uiManager.updateStatus('Outro jogador desconectou');
                this.uiManager.disableInteraction();
                break;
                
            case 'error':
                this.handleServerError(message);
                break;
        }
    }

    handleJoinedGame(message) {
        const myPlayerNumber = this.wsClient.getMyPlayerNumber();
        this.uiManager.updateStatus(`Você é o Jogador ${myPlayerNumber}`);
        this.uiManager.showMessage(`Você entrou como Jogador ${myPlayerNumber}`);
        
        if (message.piecesRemaining) {
            this.uiManager.updatePiecesCount(message.piecesRemaining);
        }
        
        if (myPlayerNumber === 1) {
            this.uiManager.updateStatus('Aguardando Jogador 2...');
            this.uiManager.showMessage('Aguardando outro jogador...');
        }
    }

    handleGameReady(message) {
        this.uiManager.updateStatus('Jogo iniciado!');
        this.uiManager.showMessage('Jogo iniciado! Boa sorte!');
        this.gameLogic.currentPlayer = message.currentPlayer;
        
        if (message.piecesRemaining) {
            this.uiManager.updatePiecesCount(message.piecesRemaining);
        }
        
        this.updateUI();
        this.uiManager.enableInteraction();
    }

    handleMoveMade(message) {
        this.gameLogic.updateFromServer(message);
        this.uiManager.updateCell(message.row, message.col, message.piece, message.player);
        this.uiManager.clearPieceSelection();
        
        if (message.piecesRemaining) {
            this.uiManager.updatePiecesCount(message.piecesRemaining);
        }
        
        if (message.gameOver) {
            this.uiManager.showWinner(message.winner);
            if (message.winner === null) {
                this.uiManager.updateStatus('Jogo terminou em empate!');
            } else {
                this.uiManager.updateStatus(`Jogador ${message.winner} venceu!`);
            }
        } else {
            this.updateUI();
        }
    }

    handleGameReset(message) {
        this.gameLogic.resetGame();
        this.uiManager.resetBoard();
        this.gameLogic.currentPlayer = message.currentPlayer;
        
        if (message.piecesRemaining) {
            this.uiManager.updatePiecesCount(message.piecesRemaining);
        }
        
        this.updateUI();
        this.uiManager.updateStatus('Jogo reiniciado!');
        this.uiManager.showMessage('Jogo reiniciado!');
        this.uiManager.enableInteraction();
    }

    handleServerError(message) {
        this.uiManager.showMessage(`Erro: ${message.message}`);
    }

    handleGameStateChange(gameState) {
        this.updateUI();
    }

    handlePieceSelection(piece) {
        this.updateUI();
    }

    handleCellClick(col, piece) {
        const myPlayerNumber = this.wsClient.getMyPlayerNumber();
        
        if (!this.gameLogic.canMakeMove(col, myPlayerNumber)) {
            return;
        }

        if (!this.wsClient.isConnected()) {
            this.uiManager.updateStatus('Não conectado ao servidor');
            return;
        }

        this.wsClient.makeMove(col, piece);
    }

    handleResetGame() {
        if (this.wsClient.isConnected()) {
            this.wsClient.resetGame();
        }
    }

    updateUI() {
        const myPlayerNumber = this.wsClient.getMyPlayerNumber();
        const gameState = this.gameLogic.getBoardState();
        
        this.uiManager.updatePlayerTurn(
            gameState.currentPlayer, 
            myPlayerNumber, 
            gameState.gameOver
        );
    }
}

// Auto-inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    const game = new GameController();
    game.init();
});