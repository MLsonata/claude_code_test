const WebSocket = require('ws');

const GAME_CONFIG = {
    CANVAS_WIDTH: 1200,
    CANVAS_HEIGHT: 800,
    FPS: 60,
    GAME_DURATION: 300,
    SYNC_RATE: 20
};

const PLAYER_COLORS = ['#3182ce', '#e53e3e', '#d69e2e', '#38a169'];

class GameServer {
    constructor(port = 8080) {
        this.port = port;
        this.wss = null;
        this.rooms = new Map();
        this.clients = new Map();
        
        this.tickRate = 1000 / GAME_CONFIG.SYNC_RATE;
    }
    
    start() {
        this.wss = new WebSocket.Server({ port: this.port });
        
        console.log(`Game server started on port ${this.port}`);
        
        this.wss.on('connection', (ws) => {
            this.handleConnection(ws);
        });
    }
    
    handleConnection(ws) {
        const clientId = this.generateId();
        
        this.clients.set(clientId, {
            ws: ws,
            id: clientId,
            roomId: null,
            playerId: null,
            isHost: false
        });
        
        console.log(`Client connected: ${clientId}`);
        
        ws.on('message', (message) => {
            this.handleMessage(clientId, JSON.parse(message));
        });
        
        ws.on('close', () => {
            this.handleDisconnect(clientId);
        });
        
        ws.on('error', (error) => {
            console.error(`WebSocket error for client ${clientId}:`, error);
        });
    }
    
    handleMessage(clientId, data) {
        const client = this.clients.get(clientId);
        if (!client) return;
        
        switch (data.type) {
            case 'create_room':
                this.createRoom(clientId);
                break;
                
            case 'join_room':
                this.joinRoom(clientId, data.targetRoomId);
                break;
                
            case 'leave_room':
                this.leaveRoom(clientId);
                break;
                
            case 'start_game':
                this.startGame(clientId, data.mapType);
                break;
                
            case 'player_input':
                this.handlePlayerInput(clientId, data.keys);
                break;
                
            case 'game_state':
                this.broadcastGameState(clientId, data.state);
                break;
                
            case 'game_end':
                this.handleGameEnd(clientId, data.results);
                break;
        }
    }
    
    handleDisconnect(clientId) {
        const client = this.clients.get(clientId);
        if (!client) return;
        
        console.log(`Client disconnected: ${clientId}`);
        
        if (client.roomId) {
            this.leaveRoom(clientId);
        }
        
        this.clients.delete(clientId);
    }
    
    createRoom(clientId) {
        const client = this.clients.get(clientId);
        if (!client) return;
        
        const roomId = this.generateRoomId();
        const playerId = 0;
        
        this.rooms.set(roomId, {
            id: roomId,
            hostId: clientId,
            players: [{
                id: playerId,
                clientId: clientId,
                name: '玩家1',
                color: PLAYER_COLORS[0],
                ready: true
            }],
            state: 'waiting',
            mapType: 'classic'
        });
        
        client.roomId = roomId;
        client.playerId = playerId;
        client.isHost = true;
        
        this.sendToClient(clientId, {
            type: 'room_created',
            roomId: roomId,
            playerId: playerId
        });
        
        console.log(`Room created: ${roomId} by client ${clientId}`);
    }
    
    joinRoom(clientId, roomId) {
        const client = this.clients.get(clientId);
        const room = this.rooms.get(roomId);
        
        if (!client || !room) {
            this.sendToClient(clientId, {
                type: 'error',
                message: 'Room not found'
            });
            return;
        }
        
        if (room.players.length >= 4) {
            this.sendToClient(clientId, {
                type: 'error',
                message: 'Room is full'
            });
            return;
        }
        
        const playerId = room.players.length;
        
        room.players.push({
            id: playerId,
            clientId: clientId,
            name: `玩家${playerId + 1}`,
            color: PLAYER_COLORS[playerId],
            ready: true
        });
        
        client.roomId = roomId;
        client.playerId = playerId;
        client.isHost = false;
        
        this.sendToClient(clientId, {
            type: 'room_joined',
            roomId: roomId,
            playerId: playerId
        });
        
        this.broadcastToRoom(roomId, {
            type: 'player_joined',
            player: {
                id: playerId,
                name: `玩家${playerId + 1}`,
                color: PLAYER_COLORS[playerId],
                ready: true
            }
        }, clientId);
        
        console.log(`Client ${clientId} joined room ${roomId}`);
    }
    
    leaveRoom(clientId) {
        const client = this.clients.get(clientId);
        if (!client || !client.roomId) return;
        
        const room = this.rooms.get(client.roomId);
        if (!room) return;
        
        room.players = room.players.filter(p => p.clientId !== clientId);
        
        this.broadcastToRoom(client.roomId, {
            type: 'player_left',
            playerId: client.playerId
        });
        
        if (room.players.length === 0) {
            this.rooms.delete(client.roomId);
            console.log(`Room ${client.roomId} deleted (empty)`);
        } else if (client.isHost) {
            room.hostId = room.players[0].clientId;
            const newHost = this.clients.get(room.hostId);
            if (newHost) {
                newHost.isHost = true;
            }
        }
        
        client.roomId = null;
        client.playerId = null;
        client.isHost = false;
        
        console.log(`Client ${clientId} left room`);
    }
    
    startGame(clientId, mapType) {
        const client = this.clients.get(clientId);
        if (!client || !client.isHost) return;
        
        const room = this.rooms.get(client.roomId);
        if (!room) return;
        
        room.state = 'playing';
        room.mapType = mapType;
        
        this.broadcastToRoom(client.roomId, {
            type: 'game_start',
            mapType: mapType
        });
        
        console.log(`Game started in room ${client.roomId}`);
    }
    
    handlePlayerInput(clientId, keys) {
        const client = this.clients.get(clientId);
        if (!client || !client.roomId) return;
        
        const room = this.rooms.get(client.roomId);
        if (!room || room.state !== 'playing') return;
        
        this.broadcastToRoom(client.roomId, {
            type: 'player_input',
            playerId: client.playerId,
            keys: keys
        }, clientId);
    }
    
    broadcastGameState(clientId, state) {
        const client = this.clients.get(clientId);
        if (!client || !client.isHost) return;
        
        this.broadcastToRoom(client.roomId, {
            type: 'game_state',
            state: state
        }, clientId);
    }
    
    handleGameEnd(clientId, results) {
        const client = this.clients.get(clientId);
        if (!client || !client.roomId) return;
        
        const room = this.rooms.get(client.roomId);
        if (!room) return;
        
        room.state = 'ended';
        
        this.broadcastToRoom(client.roomId, {
            type: 'game_end',
            results: results
        });
        
        console.log(`Game ended in room ${client.roomId}`);
    }
    
    sendToClient(clientId, data) {
        const client = this.clients.get(clientId);
        if (!client || !client.ws) return;
        
        try {
            client.ws.send(JSON.stringify(data));
        } catch (error) {
            console.error(`Failed to send to client ${clientId}:`, error);
        }
    }
    
    broadcastToRoom(roomId, data, excludeClientId = null) {
        const room = this.rooms.get(roomId);
        if (!room) return;
        
        for (const player of room.players) {
            if (excludeClientId && player.clientId === excludeClientId) continue;
            this.sendToClient(player.clientId, data);
        }
    }
    
    generateId() {
        return Math.random().toString(36).substring(2, 10);
    }
    
    generateRoomId() {
        let roomId;
        do {
            roomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        } while (this.rooms.has(roomId));
        return roomId;
    }
}

const server = new GameServer(8080);
server.start();
