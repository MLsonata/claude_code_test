class Game {
    constructor() {
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.canvas.width = GAME_CONFIG.CANVAS_WIDTH;
        this.canvas.height = GAME_CONFIG.CANVAS_HEIGHT;
        
        this.map = null;
        this.tanks = [];
        this.bullets = [];
        this.items = [];
        this.mines = [];
        this.aiControllers = [];
        
        this.keys = {};
        this.mouseDown = false;
        this.playerId = 0;
        this.isHost = false;
        this.isRunning = false;
        this.isPaused = false;
        
        this.gameTime = GAME_CONFIG.GAME_DURATION;
        this.lastTime = 0;
        this.lastItemSpawn = 0;
        this.countdown = 3;
        this.countdownStartTime = 0;
        this.gamePhase = 'lobby';
        
        this.messages = [];
        this.killMessages = [];
        
        this.onGameEnd = null;
    }
    
    init(mapType, players) {
        this.map = new GameMap(mapType);
        this.tanks = [];
        this.bullets = [];
        this.items = [];
        this.mines = [];
        this.aiControllers = [];
        this.gameTime = GAME_CONFIG.GAME_DURATION;
        this.messages = [];
        this.killMessages = [];
        this.isPaused = false;
        
        for (const player of players) {
            const spawnPoint = this.map.spawnPoints[player.id];
            const tank = new Tank(
                player.id,
                spawnPoint.x,
                spawnPoint.y,
                PLAYER_COLORS[player.id],
                player.name,
                player.isAI
            );
            tank.startInvincibility();
            this.tanks.push(tank);
            
            if (player.isAI) {
                this.aiControllers.push(new AIController(tank));
            }
        }
        
        this.isRunning = true;
        this.lastTime = Date.now();
        this.lastItemSpawn = Date.now();
        this.gamePhase = 'countdown';
        this.countdown = 3;
        this.countdownStartTime = Date.now();
    }
    
    start() {
        this.isRunning = true;
        this.lastTime = Date.now();
        this.lastItemSpawn = Date.now();
        this.gamePhase = 'playing';
        this.gameLoop();
    }
    
    gameLoop() {
        if (!this.isRunning) return;
        
        const currentTime = Date.now();
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;
        
        if (this.gamePhase === 'countdown') {
            this.updateCountdown();
        } else if (this.gamePhase === 'playing') {
            this.update(deltaTime, currentTime);
        }
        
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    updateCountdown() {
        const elapsed = (Date.now() - this.countdownStartTime) / 1000;
        this.countdown = Math.max(0, Math.ceil(3 - elapsed));
        
        if (this.countdown <= 0) {
            this.gamePhase = 'playing';
        }
    }
    
    update(deltaTime, currentTime) {
        if (this.isPaused) return;
        
        this.gameTime -= deltaTime / 1000;
        
        if (this.gameTime <= 0) {
            this.endGame();
            return;
        }
        
        const aliveCount = this.tanks.filter(t => t.isAlive || t.lives > 0).length;
        if (aliveCount <= 1 && this.tanks.filter(t => t.lives > 0).length <= 1) {
            this.endGame();
            return;
        }
        
        for (const tank of this.tanks) {
            if (tank.isAI) {
                const aiController = this.aiControllers.find(ai => ai.tank === tank);
                if (aiController) {
                    aiController.update(this.tanks, this.map, this.items, currentTime);
                }
            } else {
                tank.update(this.keys, this.map, currentTime);
            }
        }
        
        for (const tank of this.tanks) {
            if (tank.isAI) continue;
            
            let shouldShoot = false;
            
            if (tank.id === 0) {
                shouldShoot = this.mouseDown;
            } else {
                const controls = CONTROLS[tank.id];
                if (controls) {
                    shouldShoot = this.keys[controls.shoot];
                }
            }
            
            if (shouldShoot) {
                const newBullets = tank.shoot(currentTime);
                if (newBullets) {
                    this.bullets.push(...newBullets);
                }
            }
        }
        
        for (const aiController of this.aiControllers) {
            const newBullets = aiController.getPendingBullets();
            if (newBullets && newBullets.length > 0) {
                this.bullets.push(...newBullets);
            }
        }
        
        for (const bullet of this.bullets) {
            bullet.update(this.map);
            
            for (const tank of this.tanks) {
                if (bullet.checkCollision(tank)) {
                    const attacker = this.tanks.find(t => t.id === bullet.ownerId);
                    if (tank.takeDamage(bullet.ownerId)) {
                        if (attacker) {
                            attacker.kills++;
                            this.addKillMessage(attacker.name, tank.name);
                        }
                        
                        if (!tank.isAlive && tank.lives > 0) {
                            tank.respawnTime = currentTime + TANK_CONFIG.RESPAWN_DELAY;
                        }
                    }
                    bullet.active = false;
                }
            }
        }
        
        this.bullets = this.bullets.filter(b => b.active);
        
        if (currentTime - this.lastItemSpawn >= ITEM_CONFIG.SPAWN_INTERVAL) {
            if (this.items.length < ITEM_CONFIG.MAX_ITEMS) {
                this.spawnItem();
            }
            this.lastItemSpawn = currentTime;
        }
        
        for (const item of this.items) {
            item.update();
            
            for (const tank of this.tanks) {
                if (item.checkCollision(tank)) {
                    const result = item.applyTo(tank);
                    if (result) {
                        this.addMessage(result.message);
                        
                        if (result.type === 'mine' && result.mine) {
                            this.mines.push(new Mine(result.mine.x, result.mine.y, result.mine.ownerId));
                        }
                    }
                }
            }
        }
        
        this.items = this.items.filter(i => i.active);
        
        for (const mine of this.mines) {
            mine.update();
            
            for (const tank of this.tanks) {
                if (mine.checkCollision(tank)) {
                    const attacker = this.tanks.find(t => t.id === mine.ownerId);
                    if (tank.takeDamage(mine.ownerId)) {
                        if (attacker) {
                            attacker.kills++;
                            this.addKillMessage(attacker.name, tank.name);
                        }
                        
                        if (!tank.isAlive && tank.lives > 0) {
                            tank.respawnTime = currentTime + TANK_CONFIG.RESPAWN_DELAY;
                        }
                    }
                    mine.explode();
                }
            }
        }
        
        this.mines = this.mines.filter(m => m.active);
        
        for (const tank of this.tanks) {
            if (this.map.isDangerZone(tank.x, tank.y)) {
                if (tank.takeDamage(-1)) {
                    this.addMessage(`${tank.name} 进入危险区域!`);
                    if (!tank.isAlive && tank.lives > 0) {
                        tank.respawnTime = currentTime + TANK_CONFIG.RESPAWN_DELAY;
                    }
                }
            }
        }
        
        this.updateHUD();
    }
    
    spawnItem() {
        const position = this.map.getRandomEmptyPosition();
        const types = Object.keys(ITEM_CONFIG.TYPES);
        const weights = [3, 3, 2, 2, 2, 1];
        
        let totalWeight = weights.reduce((a, b) => a + b, 0);
        let random = Math.random() * totalWeight;
        let selectedIndex = 0;
        
        for (let i = 0; i < weights.length; i++) {
            random -= weights[i];
            if (random <= 0) {
                selectedIndex = i;
                break;
            }
        }
        
        const itemType = types[selectedIndex];
        this.items.push(new Item(position.x, position.y, itemType));
    }
    
    addMessage(text) {
        this.messages.push({
            text: text,
            time: Date.now()
        });
        
        if (this.messages.length > 5) {
            this.messages.shift();
        }
    }
    
    addKillMessage(attackerName, victimName) {
        this.killMessages.push({
            text: `${attackerName} 击杀了 ${victimName}`,
            time: Date.now()
        });
        
        setTimeout(() => {
            this.killMessages = this.killMessages.filter(m => m.time !== this.killMessages[0]?.time);
        }, 3000);
    }
    
    updateHUD() {
        const livesContainer = document.getElementById('player-lives');
        if (livesContainer) {
            livesContainer.innerHTML = this.tanks.map(tank => `
                <div class="player-life-group">
                    <div class="life-icon" style="background: ${tank.color}"></div>
                    <span class="life-count">${tank.lives}</span>
                </div>
            `).join('');
        }
        
        const timerElement = document.getElementById('game-timer');
        if (timerElement) {
            const minutes = Math.floor(this.gameTime / 60);
            const seconds = Math.floor(this.gameTime % 60);
            timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
        
        const killBoard = document.getElementById('kill-board');
        if (killBoard) {
            const sortedTanks = [...this.tanks].sort((a, b) => b.kills - a.kills);
            killBoard.innerHTML = sortedTanks.map(tank => `
                <div class="kill-entry">
                    <div class="kill-dot" style="background: ${tank.color}"></div>
                    <span>${tank.kills}</span>
                </div>
            `).join('');
        }
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        if (this.map) {
            this.map.render(this.ctx);
        }
        
        for (const mine of this.mines) {
            mine.render(this.ctx);
        }
        
        for (const item of this.items) {
            item.render(this.ctx);
        }
        
        for (const bullet of this.bullets) {
            bullet.render(this.ctx);
        }
        
        for (const tank of this.tanks) {
            tank.render(this.ctx);
        }
        
        if (this.gamePhase === 'countdown') {
            this.renderCountdown();
        }
        
        this.renderMessages();
    }
    
    renderCountdown() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 120px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        if (this.countdown > 0) {
            this.ctx.fillText(this.countdown.toString(), this.canvas.width / 2, this.canvas.height / 2);
        } else {
            this.ctx.fillText('GO!', this.canvas.width / 2, this.canvas.height / 2);
        }
    }
    
    renderMessages() {
        const messagesContainer = document.getElementById('game-messages');
        if (messagesContainer && this.messages.length > 0) {
            const recentMessages = this.messages.filter(m => Date.now() - m.time < 2000);
            messagesContainer.innerHTML = recentMessages.map(m => 
                `<div class="game-message">${m.text}</div>`
            ).join('');
        }
    }
    
    endGame() {
        this.isRunning = false;
        this.gamePhase = 'ended';
        
        if (this.onGameEnd) {
            const results = this.tanks.map(tank => ({
                id: tank.id,
                name: tank.name,
                color: tank.color,
                kills: tank.kills,
                lives: tank.lives,
                isAI: tank.isAI
            })).sort((a, b) => b.kills - a.kills);
            
            this.onGameEnd(results);
        }
    }
    
    handleKeyDown(e) {
        this.keys[e.code] = true;
    }
    
    handleKeyUp(e) {
        this.keys[e.code] = false;
    }
    
    handleMouseDown(e) {
        if (e.button === 0) {
            this.mouseDown = true;
        }
    }
    
    handleMouseUp(e) {
        if (e.button === 0) {
            this.mouseDown = false;
        }
    }
    
    getState() {
        return {
            gameTime: this.gameTime,
            tanks: this.tanks.map(t => t.getState()),
            bullets: this.bullets.map(b => b.getState()),
            items: this.items.map(i => i.getState()),
            mines: this.mines.map(m => ({
                x: m.x,
                y: m.y,
                ownerId: m.ownerId,
                active: m.active,
                armed: m.armed
            }))
        };
    }
    
    setState(state) {
        this.gameTime = state.gameTime;
        
        this.tanks = state.tanks.map(t => Tank.fromState(t));
        this.bullets = state.bullets.map(b => Bullet.fromState(b));
        this.items = state.items.map(i => Item.fromState(i));
        
        this.mines = state.mines.map(m => {
            const mine = new Mine(m.x, m.y, m.ownerId);
            mine.active = m.active;
            mine.armed = m.armed;
            return mine;
        });
    }
    
    pause() {
        this.isPaused = true;
    }
    
    resume() {
        this.isPaused = false;
        this.lastTime = Date.now();
    }
    
    reset() {
        this.isRunning = false;
        this.isPaused = false;
        this.gamePhase = 'lobby';
        this.tanks = [];
        this.bullets = [];
        this.items = [];
        this.mines = [];
        this.aiControllers = [];
        this.messages = [];
        this.killMessages = [];
    }
}
