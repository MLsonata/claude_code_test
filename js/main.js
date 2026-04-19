class GameApp {
    constructor() {
        this.game = new Game();
        this.ui = new UI();
        this.network = new Network();
        
        this.isOnlineMode = false;
        this.playerCount = 1;
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.setupUIHandlers();
        this.setupNetworkHandlers();
        
        this.ui.showScreen('lobby');
    }
    
    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            if (this.game.isRunning) {
                this.game.handleKeyDown(e);
            }
            
            if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
                e.preventDefault();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            if (this.game.isRunning) {
                this.game.handleKeyUp(e);
            }
        });
        
        const canvas = document.getElementById('game-canvas');
        
        canvas.addEventListener('mousedown', (e) => {
            if (this.game.isRunning) {
                this.game.handleMouseDown(e);
            }
            e.preventDefault();
        });
        
        canvas.addEventListener('mouseup', (e) => {
            if (this.game.isRunning) {
                this.game.handleMouseUp(e);
            }
        });
        
        canvas.addEventListener('mouseleave', (e) => {
            if (this.game.isRunning) {
                this.game.handleMouseUp(e);
            }
        });
        
        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
        
        window.addEventListener('blur', () => {
            if (this.game.isRunning) {
                this.game.pause();
            }
        });
        
        window.addEventListener('focus', () => {
            if (this.game.isRunning) {
                this.game.resume();
            }
        });
    }
    
    setupUIHandlers() {
        this.ui.onRoomCreated = (roomId) => {
            console.log('Room created:', roomId);
            this.isOnlineMode = false;
            this.playerCount = 1;
            
            this.ui.addPlayer({
                id: 0,
                name: '玩家1',
                color: PLAYER_COLORS[0],
                isAI: false,
                ready: true
            });
            
            this.ui.enableStartButton(true);
        };
        
        this.ui.onRoomJoined = (roomId) => {
            console.log('Room joined:', roomId);
            this.isOnlineMode = true;
        };
        
        this.ui.onRoomLeft = () => {
            console.log('Left room');
            this.isOnlineMode = false;
            this.playerCount = 1;
        };
        
        this.ui.onGameStart = (mapType) => {
            this.startLocalGame(mapType);
        };
        
        this.ui.onMapChanged = (mapType) => {
            console.log('Map selected:', mapType);
        };
        
        this.ui.onPlayAgainRequested = () => {
            this.game.reset();
        };
        
        this.ui.addHandler = () => {
            const aiCount = this.ui.players.filter(p => p.isAI).length;
            const humanCount = this.ui.players.filter(p => !p.isAI).length;
            const totalPlayers = this.ui.players.length;
            
            if (totalPlayers >= 4) {
                alert('房间已满！');
                return;
            }
            
            const aiId = this.getNextAvailableSlot();
            this.ui.addPlayer({
                id: aiId,
                name: `AI${aiCount + 1}`,
                color: PLAYER_COLORS[aiId],
                isAI: true,
                ready: true
            });
            
            this.playerCount = this.ui.players.length;
        };
        
        this.ui.removeHandler = (playerId) => {
            this.ui.players = this.ui.players.filter(p => p.id !== playerId);
            this.ui.updatePlayerList();
            this.playerCount = this.ui.players.length;
        };
        
        this.ui.pauseHandler = () => {
            this.game.pause();
        };
        
        this.ui.resumeHandler = () => {
            this.game.resume();
        };
        
        this.ui.quitHandler = () => {
            this.game.reset();
            this.ui.showScreen('lobby');
            this.ui.onLeaveRoom();
        };
    }
    
    getNextAvailableSlot() {
        const usedSlots = new Set(this.ui.players.map(p => p.id));
        for (let i = 0; i < 4; i++) {
            if (!usedSlots.has(i)) {
                return i;
            }
        }
        return 0;
    }
    
    setupNetworkHandlers() {
        this.network.on('onConnect', () => {
            console.log('Connected to server');
        });
        
        this.network.on('onDisconnect', () => {
            console.log('Disconnected from server');
            this.isOnlineMode = false;
        });
        
        this.network.on('onPlayerJoin', (player) => {
            this.ui.addPlayer(player);
        });
        
        this.network.on('onPlayerLeave', (playerId) => {
            this.ui.removePlayer(playerId);
        });
        
        this.network.on('onGameStart', (mapType, playerId) => {
            this.playerId = playerId;
            this.startOnlineGame(mapType);
        });
        
        this.network.on('onGameState', (state) => {
            if (!this.isOnlineMode || this.network.isHost) return;
            this.game.setState(state);
        });
        
        this.network.on('onGameEnd', (results) => {
            this.game.endGame();
            this.ui.showResults(results);
        });
        
        this.network.on('onError', (message) => {
            alert('Error: ' + message);
        });
    }
    
    startLocalGame(mapType) {
        this.isOnlineMode = false;
        
        this.ui.showScreen('game');
        
        this.game.init(mapType, this.ui.players);
        
        this.game.onGameEnd = (results) => {
            this.ui.showResults(results);
        };
        
        this.game.gameLoop();
    }
    
    startOnlineGame(mapType) {
        this.isOnlineMode = true;
        
        this.ui.showScreen('game');
        
        this.game.init(mapType, this.ui.players);
        
        this.game.onGameEnd = (results) => {
            this.ui.showResults(results);
            this.network.send('game_end', { results: results });
        };
        
        this.game.gameLoop();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.gameApp = new GameApp();
});
