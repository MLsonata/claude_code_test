class Bullet {
    constructor(x, y, angle, ownerId, speed = BULLET_CONFIG.SPEED) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.ownerId = ownerId;
        this.speed = speed;
        this.size = BULLET_CONFIG.SIZE;
        this.active = true;
        this.distanceTraveled = 0;
        this.maxDistance = BULLET_CONFIG.MAX_DISTANCE;
        
        this.vx = Math.cos(angle * Math.PI / 180) * this.speed;
        this.vy = Math.sin(angle * Math.PI / 180) * this.speed;
    }
    
    update(gameMap) {
        if (!this.active) return;
        
        const newX = this.x + this.vx;
        const newY = this.y + this.vy;
        
        this.distanceTraveled += Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        
        if (this.distanceTraveled >= this.maxDistance) {
            this.active = false;
            return;
        }
        
        if (gameMap.isBulletBlocking(newX, newY)) {
            if (gameMap.isDestructible(newX, newY)) {
                gameMap.destroyTile(newX, newY);
            }
            this.active = false;
            return;
        }
        
        this.x = newX;
        this.y = newY;
    }
    
    checkCollision(tank) {
        if (!this.active || tank.id === this.ownerId) return false;
        if (!tank.isAlive || tank.isInvincible()) return false;
        
        const dx = this.x - tank.x;
        const dy = this.y - tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        return distance < (this.size / 2 + tank.size / 2);
    }
    
    render(ctx) {
        if (!this.active) return;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle * Math.PI / 180);
        
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.ellipse(0, 0, this.size / 2, this.size / 3, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.ellipse(0, 0, this.size / 4, this.size / 5, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
    
    getState() {
        return {
            x: this.x,
            y: this.y,
            angle: this.angle,
            ownerId: this.ownerId,
            active: this.active
        };
    }
    
    static fromState(state) {
        const bullet = new Bullet(state.x, state.y, state.angle, state.ownerId);
        bullet.active = state.active;
        return bullet;
    }
}
