class UI {
    constructor() {
        this.screens = {
            lobby: document.getElementById('lobby'),
            game: document.getElementById('game'),
            result: document.getElementById('result')
        };
        
        this.elements = {
            roomId: document.getElementById('room-id'),
            playerCount: document.getElementById('player-count'),
            playerList: document.getElementById('player-list'),
            mapList: document.getElementById('map-list'),
            createRoomBtn: document.getElementById('create-room-btn'),
            joinRoomBtn: document.getElementById('join-room-btn'),
            startGameBtn: document.getElementById('start-game-btn'),
            leaveRoomBtn: document.getElementById('leave-room-btn'),
            roomInput: document.getElementById('room-input'),
            resultRanking: document.getElementById('result-ranking'),
            resultStats: document.getElementById('result-stats-content'),
            playAgainBtn: document.getElementById('play-again-btn'),
            backLobbyBtn: document.getElementById('back-lobby-btn'),
            addAIBtn: document.getElementById('add-ai-btn'),
            pauseBtn: document.getElementById('pause-btn'),
            pauseMenu: document.getElementById('pause-menu'),
            resumeBtn: document.getElementById('resume-btn'),
            quitBtn: document.getElementById('quit-btn')
        };
        
        this.selectedMap = 'classic';
        this.roomId = null;
        this.isHost = false;
        this.players = [];
        
        this.initEventListeners();
    }
    
    initEventListeners() {
        this.elements.createRoomBtn.addEventListener('click', () => this.onCreateRoom());
        this.elements.joinRoomBtn.addEventListener('click', () => this.onJoinRoom());
        this.elements.startGameBtn.addEventListener('click', () => this.onStartGame());
        this.elements.leaveRoomBtn.addEventListener('click', () => this.onLeaveRoom());
        this.elements.playAgainBtn.addEventListener('click', () => this.onPlayAgain());
        this.elements.backLobbyBtn.addEventListener('click', () => this.onBackLobby());
        
        if (this.elements.addAIBtn) {
            this.elements.addAIBtn.addEventListener('click', () => this.onAddAI());
        }
        
        if (this.elements.pauseBtn) {
            this.elements.pauseBtn.addEventListener('click', () => this.onPause());
        }
        
        if (this.elements.resumeBtn) {
            this.elements.resumeBtn.addEventListener('click', () => this.onResume());
        }
        
        if (this.elements.quitBtn) {
            this.elements.quitBtn.addEventListener('click', () => this.onQuit());
        }
        
        const mapOptions = this.elements.mapList.querySelectorAll('.map-option');
        mapOptions.forEach(option => {
            option.addEventListener('click', () => this.onMapSelect(option));
        });
        
        this.elements.roomInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.onJoinRoom();
            }
        });
        
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' && this.screens.game.style.display !== 'none') {
                if (this.elements.pauseMenu.style.display === 'none') {
                    this.onPause();
                } else {
                    this.onResume();
                }
            }
        });
    }
    
    onAddAI() {
        if (this.addHandler) {
            this.addHandler();
        }
    }
    
    onRemoveAI(playerId) {
        if (this.removeHandler) {
            this.removeHandler(playerId);
        }
    }
    
    onPause() {
        if (this.pauseHandler) {
            this.pauseHandler();
        }
        this.elements.pauseMenu.style.display = 'flex';
    }
    
    onResume() {
        if (this.resumeHandler) {
            this.resumeHandler();
        }
        this.elements.pauseMenu.style.display = 'none';
    }
    
    onQuit() {
        this.elements.pauseMenu.style.display = 'none';
        if (this.quitHandler) {
            this.quitHandler();
        }
    }
    
    onCreateRoom() {
        this.roomId = this.generateRoomId();
        this.isHost = true;
        
        this.elements.roomId.textContent = this.roomId;
        this.elements.createRoomBtn.style.display = 'none';
        this.elements.joinRoomBtn.parentElement.style.display = 'none';
        this.elements.leaveRoomBtn.style.display = 'inline-block';
        this.elements.addAIBtn.style.display = 'inline-block';
        this.elements.startGameBtn.disabled = false;
        
        this.updatePlayerList();
        
        if (this.onRoomCreated) {
            this.onRoomCreated(this.roomId);
        }
    }
    
    onJoinRoom() {
        const roomId = this.elements.roomInput.value.trim();
        if (!roomId) {
            alert('请输入房间号');
            return;
        }
        
        this.roomId = roomId;
        this.isHost = false;
        
        this.elements.roomId.textContent = this.roomId;
        this.elements.createRoomBtn.style.display = 'none';
        this.elements.joinRoomBtn.parentElement.style.display = 'none';
        this.elements.leaveRoomBtn.style.display = 'inline-block';
        
        if (this.onRoomJoined) {
            this.onRoomJoined(roomId);
        }
    }
    
    onLeaveRoom() {
        this.roomId = null;
        this.isHost = false;
        this.players = [];
        
        this.elements.roomId.textContent = '--';
        this.elements.playerCount.textContent = '0';
        this.elements.createRoomBtn.style.display = 'inline-block';
        this.elements.joinRoomBtn.parentElement.style.display = 'flex';
        this.elements.leaveRoomBtn.style.display = 'none';
        this.elements.addAIBtn.style.display = 'none';
        this.elements.startGameBtn.disabled = true;
        
        this.updatePlayerList();
        
        if (this.onRoomLeft) {
            this.onRoomLeft();
        }
    }
    
    onStartGame() {
        if (this.onGameStart) {
            this.onGameStart(this.selectedMap);
        }
    }
    
    onMapSelect(option) {
        const mapOptions = this.elements.mapList.querySelectorAll('.map-option');
        mapOptions.forEach(opt => opt.classList.remove('selected'));
        option.classList.add('selected');
        this.selectedMap = option.dataset.map;
        
        if (this.onMapChanged) {
            this.onMapChanged(this.selectedMap);
        }
    }
    
    onPlayAgain() {
        this.showScreen('lobby');
        
        if (this.onPlayAgainRequested) {
            this.onPlayAgainRequested();
        }
    }
    
    onBackLobby() {
        this.showScreen('lobby');
        this.onLeaveRoom();
    }
    
    generateRoomId() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }
    
    showScreen(screenName) {
        Object.keys(this.screens).forEach(key => {
            if (key === screenName) {
                this.screens[key].style.display = 'flex';
            } else {
                this.screens[key].style.display = 'none';
            }
        });
    }
    
    updatePlayerList() {
        const slots = this.elements.playerList.querySelectorAll('.player-slot');
        
        slots.forEach((slot, index) => {
            const player = this.players.find(p => p.id === index);
            const colorSpan = slot.querySelector('.player-color');
            const nameSpan = slot.querySelector('.player-name');
            const statusSpan = slot.querySelector('.player-status');
            
            let removeBtn = slot.querySelector('.remove-btn');
            
            if (player) {
                colorSpan.style.background = player.color;
                nameSpan.textContent = player.name + (player.isAI ? ' (AI)' : '');
                statusSpan.textContent = player.ready ? '准备' : '等待';
                slot.classList.add('active');
                if (player.ready) {
                    slot.classList.add('ready');
                }
                
                if (player.isAI) {
                    if (!removeBtn) {
                        removeBtn = document.createElement('button');
                        removeBtn.className = 'remove-btn';
                        removeBtn.textContent = '删除';
                        slot.appendChild(removeBtn);
                    }
                    removeBtn.onclick = () => this.onRemoveAI(player.id);
                    removeBtn.style.display = 'inline-block';
                } else if (removeBtn) {
                    removeBtn.style.display = 'none';
                }
            } else {
                colorSpan.style.background = PLAYER_COLORS[index];
                nameSpan.textContent = '等待加入...';
                statusSpan.textContent = '';
                slot.classList.remove('active', 'ready');
                if (removeBtn) {
                    removeBtn.style.display = 'none';
                }
            }
        });
        
        this.elements.playerCount.textContent = this.players.length.toString();
    }
    
    showResults(results) {
        this.showScreen('result');
        
        const rankingHtml = results.map((result, index) => `
            <div class="ranking-item">
                <span class="ranking-position">${index + 1}</span>
                <span class="ranking-color" style="background: ${result.color}"></span>
                <span class="ranking-name">${result.name}${result.isAI ? ' (AI)' : ''}</span>
                <span class="ranking-kills">${result.kills} 击杀</span>
            </div>
        `).join('');
        
        this.elements.resultRanking.innerHTML = rankingHtml;
        
        const statsHtml = `
            <div class="stat-row">
                <span>游戏时长</span>
                <span>${GAME_CONFIG.GAME_DURATION} 秒</span>
            </div>
            <div class="stat-row">
                <span>总击杀数</span>
                <span>${results.reduce((sum, r) => sum + r.kills, 0)}</span>
            </div>
            <div class="stat-row">
                <span>获胜者</span>
                <span style="color: ${results[0]?.color}">${results[0]?.name || '无'}</span>
            </div>
        `;
        
        this.elements.resultStats.innerHTML = statsHtml;
    }
    
    addPlayer(player) {
        if (!this.players.find(p => p.id === player.id)) {
            this.players.push(player);
            this.updatePlayerList();
        }
    }
    
    removePlayer(playerId) {
        this.players = this.players.filter(p => p.id !== playerId);
        this.updatePlayerList();
    }
    
    setPlayerReady(playerId, ready) {
        const player = this.players.find(p => p.id === playerId);
        if (player) {
            player.ready = ready;
            this.updatePlayerList();
        }
    }
    
    enableStartButton(enabled) {
        this.elements.startGameBtn.disabled = !enabled;
    }
}
