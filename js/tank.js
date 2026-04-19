class Tank {
    constructor(id, x, y, color, name, isAI = false) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.color = color;
        this.name = name;
        this.isAI = isAI;
        this.size = TANK_CONFIG.SIZE;
        this.speed = TANK_CONFIG.SPEED;
        this.rotationSpeed = TANK_CONFIG.ROTATION_SPEED;
        this.angle = 0;
        
        this.lives = TANK_CONFIG.INITIAL_LIVES;
        this.maxLives = TANK_CONFIG.MAX_LIVES;
        this.isAlive = true;
        this.kills = 0;
        
        this.lastShootTime = 0;
        this.shootCooldown = TANK_CONFIG.SHOOT_COOLDOWN;
        
        this.invincible = false;
        this.invincibleStartTime = 0;
        this.invincibleDuration = TANK_CONFIG.INVINCIBLE_TIME;
        
        this.respawnDelay = TANK_CONFIG.RESPAWN_DELAY;
        this.respawnTime = 0;
        
        this.effects = {
            rapidFire: { active: false, endTime: 0 },
            shield: { active: false, endTime: 0 },
            spreadShot: { active: false, endTime: 0 },
            stealth: { active: false, endTime: 0 }
        };
        
        this.moving = false;
        this.direction = { x: 0, y: 0 };
        
        this.lastDirection = 0;
    }
    
    update(keys, gameMap, currentTime) {
        if (!this.isAlive) {
            if (currentTime >= this.respawnTime && this.lives > 0) {
                this.respawn(gameMap);
            }
            return;
        }
        
        this.updateEffects(currentTime);
        
        if (this.isAI) return;
        
        const controls = CONTROLS[this.id];
        if (!controls) return;
        
        let moveX = 0;
        let moveY = 0;
        
        if (keys[controls.up]) moveY = -1;
        if (keys[controls.down]) moveY = 1;
        if (keys[controls.left]) moveX = -1;
        if (keys[controls.right]) moveX = 1;
        
        if (moveX !== 0 && moveY !== 0) {
            if (this.lastDirection === 0) {
                moveY = 0;
            } else {
                moveX = 0;
            }
        }
        
        if (moveX !== 0) {
            this.lastDirection = 0;
        } else if (moveY !== 0) {
            this.lastDirection = 1;
        }
        
        if (moveX !== 0 || moveY !== 0) {
            this.moving = true;
            
            let targetAngle;
            if (moveX !== 0) {
                targetAngle = moveX > 0 ? 0 : 180;
            } else {
                targetAngle = moveY > 0 ? 90 : 270;
            }
            this.angle = targetAngle;
            
            const newX = this.x + moveX * this.speed;
            const newY = this.y + moveY * this.speed;
            
            if (this.canMoveTo(newX, newY, gameMap)) {
                this.x = newX;
                this.y = newY;
            } else if (this.canMoveTo(newX, this.y, gameMap)) {
                this.x = newX;
            } else if (this.canMoveTo(this.x, newY, gameMap)) {
                this.y = newY;
            }
        } else {
            this.moving = false;
        }
        
        this.direction.x = moveX;
        this.direction.y = moveY;
    }
    
    canMoveTo(x, y, gameMap) {
        const halfSize = this.size / 2 - 2;
        
        const corners = [
            { x: x - halfSize, y: y - halfSize },
            { x: x + halfSize, y: y - halfSize },
            { x: x - halfSize, y: y + halfSize },
            { x: x + halfSize, y: y + halfSize }
        ];
        
        for (const corner of corners) {
            if (!gameMap.isWalkable(corner.x, corner.y)) {
                return false;
            }
        }
        
        return true;
    }
    
    shoot(currentTime) {
        if (!this.isAlive) return null;
        
        const cooldown = this.effects.rapidFire.active ? this.shootCooldown / 2 : this.shootCooldown;
        
        if (currentTime - this.lastShootTime < cooldown) return null;
        
        this.lastShootTime = currentTime;
        
        if (this.effects.spreadShot.active) {
            const angles = [this.angle - 15, this.angle, this.angle + 15];
            return angles.map(angle => new Bullet(
                this.x + Math.cos(angle * Math.PI / 180) * (this.size / 2 + 5),
                this.y + Math.sin(angle * Math.PI / 180) * (this.size / 2 + 5),
                angle,
                this.id
            ));
        }
        
        return [new Bullet(
            this.x + Math.cos(this.angle * Math.PI / 180) * (this.size / 2 + 5),
            this.y + Math.sin(this.angle * Math.PI / 180) * (this.size / 2 + 5),
            this.angle,
            this.id
        )];
    }
    
    takeDamage(attackerId) {
        if (this.invincible || this.effects.shield.active) return false;
        
        this.lives--;
        
        if (this.lives <= 0) {
            this.isAlive = false;
            this.lives = 0;
        }
        
        return true;
    }
    
    heal(amount = 1) {
        if (this.lives < this.maxLives) {
            this.lives += amount;
            if (this.lives > this.maxLives) {
                this.lives = this.maxLives;
            }
            return true;
        }
        return false;
    }
    
    respawn(gameMap) {
        const spawnPoint = gameMap.spawnPoints[this.id];
        this.x = spawnPoint.x;
        this.y = spawnPoint.y;
        this.isAlive = true;
        this.startInvincibility();
    }
    
    startInvincibility() {
        this.invincible = true;
        this.invincibleStartTime = Date.now();
    }
    
    isInvincible() {
        return this.invincible || this.effects.shield.active;
    }
    
    updateEffects(currentTime) {
        if (this.invincible && currentTime - this.invincibleStartTime >= this.invincibleDuration) {
            this.invincible = false;
        }
        
        for (const effectName in this.effects) {
            const effect = this.effects[effectName];
            if (effect.active && currentTime >= effect.endTime) {
                effect.active = false;
            }
        }
    }
    
    applyEffect(effectType, duration) {
        if (this.effects[effectType]) {
            this.effects[effectType].active = true;
            this.effects[effectType].endTime = Date.now() + duration;
            return true;
        }
        return false;
    }
    
    isVisible() {
        return !this.effects.stealth.active;
    }
    
    render(ctx) {
        if (!this.isAlive) return;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle * Math.PI / 180);
        
        if (this.invincible || this.effects.shield.active) {
            ctx.globalAlpha = 0.5 + Math.sin(Date.now() / 100) * 0.3;
        }
        
        if (this.effects.stealth.active) {
            ctx.globalAlpha = 0.2;
        }
        
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        
        ctx.fillStyle = this.darkenColor(this.color, 30);
        ctx.fillRect(-this.size / 2 + 3, -this.size / 2 + 3, this.size - 6, this.size - 6);
        
        ctx.fillStyle = this.color;
        ctx.fillRect(this.size / 4, -4, this.size / 2, 8);
        
        ctx.fillStyle = '#333';
        ctx.fillRect(-this.size / 2 + 2, -this.size / 2 + 2, 6, 6);
        ctx.fillRect(this.size / 2 - 8, -this.size / 2 + 2, 6, 6);
        ctx.fillRect(-this.size / 2 + 2, this.size / 2 - 8, 6, 6);
        ctx.fillRect(this.size / 2 - 8, this.size / 2 - 8, 6, 6);
        
        if (this.effects.shield.active) {
            ctx.strokeStyle = '#4299e1';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, this.size / 2 + 5, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        if (this.effects.rapidFire.active) {
            ctx.fillStyle = '#ed8936';
            ctx.beginPath();
            ctx.arc(0, -this.size / 2 - 8, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        if (this.effects.spreadShot.active) {
            ctx.fillStyle = '#9f7aea';
            ctx.beginPath();
            ctx.arc(0, this.size / 2 + 8, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    darkenColor(color, amount) {
        const hex = color.replace('#', '');
        const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - amount);
        const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - amount);
        const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - amount);
        return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    }
    
    getState() {
        return {
            id: this.id,
            x: this.x,
            y: this.y,
            angle: this.angle,
            color: this.color,
            name: this.name,
            isAI: this.isAI,
            lives: this.lives,
            isAlive: this.isAlive,
            kills: this.kills,
            invincible: this.invincible,
            effects: {
                rapidFire: this.effects.rapidFire.active,
                shield: this.effects.shield.active,
                spreadShot: this.effects.spreadShot.active,
                stealth: this.effects.stealth.active
            }
        };
    }
    
    static fromState(state) {
        const tank = new Tank(state.id, state.x, state.y, state.color, state.name, state.isAI);
        tank.angle = state.angle;
        tank.lives = state.lives;
        tank.isAlive = state.isAlive;
        tank.kills = state.kills;
        tank.invincible = state.invincible;
        return tank;
    }
}
