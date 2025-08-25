export class WebSocketClient {
    constructor() {
        this.ws = null;
        this.gameId = 'game1';
        this.playerId = 'player_' + Math.random().toString(36).substr(2, 9);
        this.myPlayerNumber = null;
        this.onMessage = null;
        this.onConnectionChange = null;
    }

    connect() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}`;
        
        this.ws = new WebSocket(wsUrl);
        
        this.ws.onopen = () => {
            console.log('Conectado ao servidor');
            this.onConnectionChange?.('connected');
            
            this.send({
                type: 'join_game',
                gameId: this.gameId,
                playerId: this.playerId
            });
        };
        
        this.ws.onmessage = (event) => {
            const message = JSON.parse(event.data);
            this.handleMessage(message);
        };
        
        this.ws.onclose = () => {
            console.log('Conexão fechada');
            this.onConnectionChange?.('disconnected');
            setTimeout(() => this.connect(), 3000);
        };
        
        this.ws.onerror = (error) => {
            console.error('Erro WebSocket:', error);
            this.onConnectionChange?.('error');
        };
    }

    handleMessage(message) {
        if (message.type === 'joined_game') {
            this.myPlayerNumber = message.playerNumber;
        }
        
        this.onMessage?.(message);
    }

    send(message) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        }
    }

    makeMove(col, piece) {
        this.send({
            type: 'make_move',
            col: col,
            piece: piece
        });
    }

    resetGame() {
        this.send({
            type: 'reset_game'
        });
    }

    getMyPlayerNumber() {
        return this.myPlayerNumber;
    }

    isConnected() {
        return this.ws && this.ws.readyState === WebSocket.OPEN;
    }
}