class Item {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.size = 30;
        this.active = true;
        this.spawnTime = Date.now();
        this.existTime = ITEM_CONFIG.EXIST_TIME;
        this.pulsePhase = 0;
        
        this.config = ITEM_CONFIG.TYPES[type];
    }
    
    update() {
        if (!this.active) return;
        
        this.pulsePhase += 0.1;
        
        if (Date.now() - this.spawnTime >= this.existTime) {
            this.active = false;
        }
    }
    
    checkCollision(tank) {
        if (!this.active || !tank.isAlive) return false;
        
        const dx = this.x - tank.x;
        const dy = this.y - tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        return distance < (this.size / 2 + tank.size / 2);
    }
    
    applyTo(tank) {
        if (!this.active) return null;
        
        this.active = false;
        
        switch (this.config.effect) {
            case 'health':
                if (tank.heal(1)) {
                    return { message: `${tank.name} 获得生命恢复!`, type: 'health' };
                }
                this.active = true;
                return null;
                
            case 'rapidFire':
                tank.applyEffect('rapidFire', this.config.duration);
                return { message: `${tank.name} 获得快速射击!`, type: 'rapidFire' };
                
            case 'shield':
                tank.applyEffect('shield', this.config.duration);
                return { message: `${tank.name} 获得护盾!`, type: 'shield' };
                
            case 'spreadShot':
                tank.applyEffect('spreadShot', this.config.duration);
                return { message: `${tank.name} 获得散弹!`, type: 'spreadShot' };
                
            case 'stealth':
                tank.applyEffect('stealth', this.config.duration);
                return { message: `${tank.name} 进入隐形状态!`, type: 'stealth' };
                
            case 'mine':
                return { 
                    message: `${tank.name} 获得地雷!`, 
                    type: 'mine',
                    mine: { x: tank.x, y: tank.y, ownerId: tank.id }
                };
                
            default:
                return null;
        }
    }
    
    getRemainingTime() {
        const elapsed = Date.now() - this.spawnTime;
        return Math.max(0, this.existTime - elapsed);
    }
    
    render(ctx) {
        if (!this.active) return;
        
        const pulse = Math.sin(this.pulsePhase) * 0.2 + 1;
        const remainingRatio = this.getRemainingTime() / this.existTime;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.scale(pulse, pulse);
        
        ctx.globalAlpha = 0.3 + remainingRatio * 0.7;
        
        ctx.fillStyle = this.config.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.size / 2, 0, Math.PI * 2);
        ctx.stroke();
        
        this.renderIcon(ctx);
        
        if (remainingRatio < 0.3) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const seconds = Math.ceil(this.getRemainingTime() / 1000);
            ctx.fillText(seconds.toString(), 0, this.size / 2 + 15);
        }
        
        ctx.restore();
    }
    
    renderIcon(ctx) {
        ctx.fillStyle = '#fff';
        
        switch (this.config.effect) {
            case 'health':
                ctx.fillRect(-8, -2, 16, 4);
                ctx.fillRect(-2, -8, 4, 16);
                break;
                
            case 'rapidFire':
                ctx.beginPath();
                ctx.moveTo(-8, -5);
                ctx.lineTo(8, 0);
                ctx.lineTo(-8, 5);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(-3, -5);
                ctx.lineTo(13, 0);
                ctx.lineTo(-3, 5);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'shield':
                ctx.beginPath();
                ctx.moveTo(0, -10);
                ctx.lineTo(10, -5);
                ctx.lineTo(10, 5);
                ctx.lineTo(0, 12);
                ctx.lineTo(-10, 5);
                ctx.lineTo(-10, -5);
                ctx.closePath();
                ctx.stroke();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.fill();
                break;
                
            case 'spreadShot':
                ctx.beginPath();
                ctx.moveTo(0, -10);
                ctx.lineTo(3, 0);
                ctx.lineTo(0, 10);
                ctx.lineTo(-3, 0);
                ctx.closePath();
                ctx.fill();
                ctx.fillRect(-10, -2, 6, 4);
                ctx.fillRect(4, -2, 6, 4);
                break;
                
            case 'mine':
                ctx.beginPath();
                ctx.moveTo(0, -8);
                ctx.lineTo(8, 6);
                ctx.lineTo(-8, 6);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#f56565';
                ctx.beginPath();
                ctx.arc(0, 0, 4, 0, Math.PI * 2);
                ctx.fill();
                break;
                
            case 'stealth':
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 0.3;
                ctx.beginPath();
                ctx.arc(-3, -3, 5, 0, Math.PI * 2);
                ctx.fill();
                break;
        }
    }
    
    getState() {
        return {
            x: this.x,
            y: this.y,
            type: this.type,
            active: this.active,
            remainingTime: this.getRemainingTime()
        };
    }
    
    static fromState(state) {
        const item = new Item(state.x, state.y, state.type);
        item.active = state.active;
        return item;
    }
}

class Mine {
    constructor(x, y, ownerId) {
        this.x = x;
        this.y = y;
        this.ownerId = ownerId;
        this.size = 20;
        this.active = true;
        this.armed = false;
        this.armTime = 1000;
        this.spawnTime = Date.now();
    }
    
    update() {
        if (!this.active) return;
        
        if (!this.armed && Date.now() - this.spawnTime >= this.armTime) {
            this.armed = true;
        }
    }
    
    checkCollision(tank) {
        if (!this.active || !this.armed || tank.id === this.ownerId) return false;
        if (!tank.isAlive) return false;
        
        const dx = this.x - tank.x;
        const dy = this.y - tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        return distance < (this.size / 2 + tank.size / 2);
    }
    
    explode() {
        this.active = false;
    }
    
    render(ctx) {
        if (!this.active) return;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        
        ctx.fillStyle = this.armed ? '#f56565' : '#a0aec0';
        ctx.beginPath();
        ctx.moveTo(0, -this.size / 2);
        ctx.lineTo(this.size / 2, this.size / 3);
        ctx.lineTo(-this.size / 2, this.size / 3);
        ctx.closePath();
        ctx.fill();
        
        if (!this.armed) {
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('...', 0, 0);
        }
        
        ctx.restore();
    }
}
