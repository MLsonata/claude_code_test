class Network {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.roomId = null;
        this.playerId = null;
        this.isHost = false;
        
        this.handlers = {
            onConnect: null,
            onDisconnect: null,
            onPlayerJoin: null,
            onPlayerLeave: null,
            onGameStart: null,
            onGameState: null,
            onGameEnd: null,
            onError: null
        };
    }
    
    connect(serverUrl) {
        if (typeof WebSocket === 'undefined') {
            console.log('WebSocket not available, running in offline mode');
            return false;
        }
        
        try {
            this.socket = new WebSocket(serverUrl);
            
            this.socket.onopen = () => {
                this.isConnected = true;
                console.log('Connected to server');
                if (this.handlers.onConnect) {
                    this.handlers.onConnect();
                }
            };
            
            this.socket.onclose = () => {
                this.isConnected = false;
                console.log('Disconnected from server');
                if (this.handlers.onDisconnect) {
                    this.handlers.onDisconnect();
                }
            };
            
            this.socket.onerror = (error) => {
                console.error('WebSocket error:', error);
                if (this.handlers.onError) {
                    this.handlers.onError('Connection error');
                }
            };
            
            this.socket.onmessage = (event) => {
                this.handleMessage(JSON.parse(event.data));
            };
            
            return true;
        } catch (error) {
            console.error('Failed to connect:', error);
            return false;
        }
    }
    
    disconnect() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
        this.isConnected = false;
        this.roomId = null;
        this.playerId = null;
    }
    
    handleMessage(data) {
        switch (data.type) {
            case 'room_created':
                this.roomId = data.roomId;
                this.playerId = data.playerId;
                this.isHost = true;
                break;
                
            case 'room_joined':
                this.roomId = data.roomId;
                this.playerId = data.playerId;
                this.isHost = false;
                break;
                
            case 'player_joined':
                if (this.handlers.onPlayerJoin) {
                    this.handlers.onPlayerJoin(data.player);
                }
                break;
                
            case 'player_left':
                if (this.handlers.onPlayerLeave) {
                    this.handlers.onPlayerLeave(data.playerId);
                }
                break;
                
            case 'game_start':
                if (this.handlers.onGameStart) {
                    this.handlers.onGameStart(data.mapType, data.playerId);
                }
                break;
                
            case 'game_state':
                if (this.handlers.onGameState) {
                    this.handlers.onGameState(data.state);
                }
                break;
                
            case 'game_end':
                if (this.handlers.onGameEnd) {
                    this.handlers.onGameEnd(data.results);
                }
                break;
                
            case 'error':
                if (this.handlers.onError) {
                    this.handlers.onError(data.message);
                }
                break;
        }
    }
    
    send(type, data = {}) {
        if (!this.isConnected || !this.socket) {
            console.log('Not connected, cannot send:', type);
            return false;
        }
        
        const message = JSON.stringify({
            type: type,
            ...data,
            roomId: this.roomId,
            playerId: this.playerId
        });
        
        try {
            this.socket.send(message);
            return true;
        } catch (error) {
            console.error('Failed to send message:', error);
            return false;
        }
    }
    
    createRoom() {
        return this.send('create_room');
    }
    
    joinRoom(roomId) {
        return this.send('join_room', { targetRoomId: roomId });
    }
    
    leaveRoom() {
        const result = this.send('leave_room');
        this.roomId = null;
        this.playerId = null;
        this.isHost = false;
        return result;
    }
    
    startGame(mapType) {
        return this.send('start_game', { mapType: mapType });
    }
    
    sendPlayerInput(keys) {
        return this.send('player_input', { keys: keys });
    }
    
    sendGameState(state) {
        return this.send('game_state', { state: state });
    }
    
    on(event, handler) {
        if (this.handlers.hasOwnProperty(event)) {
            this.handlers[event] = handler;
        }
    }
    
    off(event) {
        if (this.handlers.hasOwnProperty(event)) {
            this.handlers[event] = null;
        }
    }
}
