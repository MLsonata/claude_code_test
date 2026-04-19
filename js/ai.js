class AIController {
    constructor(tank) {
        this.tank = tank;
        this.state = 'patrol';
        this.targetEnemy = null;
        this.targetItem = null;
        this.lastStateUpdate = 0;
        this.lastShootTime = 0;
        this.stuckCounter = 0;
        this.lastPosition = { x: tank.x, y: tank.y };
        this.wanderDirection = this.getRandomDirection();
        this.wanderChangeTime = 0;
        this.pendingBullets = [];
        
        this.patrolPoints = [];
        this.currentPatrolIndex = 0;
        this.patrolDirection = 1;
        
        this.lastRandomShootTime = 0;
        this.randomShootInterval = 2000 + Math.random() * 3000;
        
        this.explorationTarget = null;
        this.explorationTime = 0;
        
        this.aggressionLevel = 0.3 + Math.random() * 0.4;
        this.cautiousLevel = 0.2 + Math.random() * 0.3;
    }
    
    getPendingBullets() {
        const bullets = this.pendingBullets;
        this.pendingBullets = [];
        return bullets;
    }
    
    update(tanks, gameMap, items, currentTime) {
        if (!this.tank.isAlive) return;
        
        if (currentTime - this.lastStateUpdate >= AI_CONFIG.STATE_UPDATE_INTERVAL) {
            this.updateState(tanks, items, currentTime);
            this.lastStateUpdate = currentTime;
        }
        
        this.checkStuck();
        
        switch (this.state) {
            case 'patrol':
                this.patrol(gameMap, currentTime);
                break;
            case 'explore':
                this.explore(gameMap, currentTime);
                break;
            case 'hunt':
                this.hunt(tanks, gameMap, currentTime);
                break;
            case 'attack':
                this.attack(tanks, gameMap, currentTime);
                break;
            case 'evade':
                this.evade(gameMap, currentTime);
                break;
            case 'collect':
                this.collectItem(gameMap, currentTime);
                break;
            case 'defend':
                this.defend(gameMap, currentTime);
                break;
        }
        
        this.tryRandomShoot(currentTime);
    }
    
    updateState(tanks, items, currentTime) {
        const enemies = tanks.filter(t => t.id !== this.tank.id && t.isAlive);
        
        const visibleEnemies = enemies.filter(e => e.isVisible());
        const nearestEnemy = this.findNearest(visibleEnemies);
        const nearestEnemyDistance = nearestEnemy ? this.getDistance(nearestEnemy) : Infinity;
        
        const nearestItem = this.findNearestItem(items);
        const nearestItemDistance = nearestItem ? this.getDistance(nearestItem) : Infinity;
        
        if (this.tank.lives <= 1 && nearestEnemyDistance < 250) {
            this.state = 'evade';
            this.targetEnemy = nearestEnemy;
            return;
        }
        
        if (nearestItemDistance < 200 && this.tank.lives < TANK_CONFIG.MAX_LIVES) {
            this.state = 'collect';
            this.targetItem = nearestItem;
            return;
        }
        
        if (nearestEnemyDistance < 150 * this.aggressionLevel) {
            this.state = 'attack';
            this.targetEnemy = nearestEnemy;
            return;
        }
        
        if (nearestEnemyDistance < 350 && Math.random() < this.aggressionLevel) {
            this.state = 'hunt';
            this.targetEnemy = nearestEnemy;
            return;
        }
        
        if (nearestItemDistance < 300 && Math.random() < 0.3) {
            this.state = 'collect';
            this.targetItem = nearestItem;
            return;
        }
        
        if (Math.random() < 0.3) {
            this.state = 'explore';
            this.explorationTarget = this.getRandomExplorationTarget(gameMap);
            this.explorationTime = currentTime;
        } else if (Math.random() < 0.5) {
            this.state = 'patrol';
            this.generatePatrolPoints(gameMap);
        } else {
            this.state = 'patrol';
        }
    }
    
    findNearest(targets) {
        if (targets.length === 0) return null;
        
        let nearest = null;
        let nearestDistance = Infinity;
        
        for (const target of targets) {
            const distance = this.getDistance(target);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = target;
            }
        }
        
        return nearest;
    }
    
    findNearestItem(items) {
        if (!items || items.length === 0) return null;
        
        let nearest = null;
        let nearestDistance = Infinity;
        
        for (const item of items) {
            if (!item.active) continue;
            const distance = this.getDistance(item);
            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearest = item;
            }
        }
        
        return nearest;
    }
    
    patrol(gameMap, currentTime) {
        if (this.patrolPoints.length === 0) {
            this.generatePatrolPoints(gameMap);
        }
        
        if (this.patrolPoints.length === 0) {
            this.wander(gameMap, currentTime);
            return;
        }
        
        const target = this.patrolPoints[this.currentPatrolIndex];
        const dx = target.x - this.tank.x;
        const dy = target.y - this.tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 50) {
            this.currentPatrolIndex += this.patrolDirection;
            
            if (this.currentPatrolIndex >= this.patrolPoints.length) {
                this.patrolDirection = -1;
                this.currentPatrolIndex = this.patrolPoints.length - 2;
            } else if (this.currentPatrolIndex < 0) {
                this.patrolDirection = 1;
                this.currentPatrolIndex = 1;
            }
        } else {
            const direction = { x: dx / distance, y: dy / distance };
            this.moveInDirection(direction, gameMap);
        }
    }
    
    generatePatrolPoints(gameMap) {
        this.patrolPoints = [];
        
        const centerX = gameMap.width / 2;
        const centerY = gameMap.height / 2;
        const radius = Math.min(gameMap.width, gameMap.height) / 3;
        
        const numPoints = 4 + Math.floor(Math.random() * 4);
        for (let i = 0; i < numPoints; i++) {
            const angle = (i / numPoints) * Math.PI * 2 + Math.random() * 0.5;
            const r = radius * (0.5 + Math.random() * 0.5);
            const x = centerX + Math.cos(angle) * r;
            const y = centerY + Math.sin(angle) * r;
            
            if (gameMap.isWalkable(x, y)) {
                this.patrolPoints.push({ x, y });
            }
        }
        
        this.currentPatrolIndex = 0;
        this.patrolDirection = 1;
    }
    
    explore(gameMap, currentTime) {
        if (!this.explorationTarget || currentTime - this.explorationTime > 10000) {
            this.explorationTarget = this.getRandomExplorationTarget(gameMap);
            this.explorationTime = currentTime;
        }
        
        const dx = this.explorationTarget.x - this.tank.x;
        const dy = this.explorationTarget.y - this.tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 50) {
            this.explorationTarget = this.getRandomExplorationTarget(gameMap);
        } else {
            const direction = { x: dx / distance, y: dy / distance };
            this.moveInDirection(direction, gameMap);
        }
    }
    
    getRandomExplorationTarget(gameMap) {
        if (!gameMap) {
            return { x: 100 + Math.random() * 1000, y: 100 + Math.random() * 600 };
        }
        const margin = 100;
        const x = margin + Math.random() * (gameMap.width - margin * 2);
        const y = margin + Math.random() * (gameMap.height - margin * 2);
        return { x, y };
    }
    
    hunt(tanks, gameMap, currentTime) {
        if (!this.targetEnemy || !this.targetEnemy.isAlive) {
            this.state = 'patrol';
            return;
        }
        
        const dx = this.targetEnemy.x - this.tank.x;
        const dy = this.targetEnemy.y - this.tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        let targetAngle;
        if (Math.abs(dx) > Math.abs(dy)) {
            targetAngle = dx > 0 ? 0 : 180;
        } else {
            targetAngle = dy > 0 ? 90 : 270;
        }
        this.tank.angle = targetAngle;
        
        if (distance > 100) {
            const direction = { x: dx / distance, y: dy / distance };
            this.moveInDirection(direction, gameMap);
        }
        
        if (distance < 300 && Math.random() < 0.3) {
            if (currentTime - this.lastShootTime >= AI_CONFIG.SHOOT_INTERVAL) {
                const newBullets = this.tank.shoot(currentTime);
                if (newBullets) {
                    this.pendingBullets.push(...newBullets);
                }
                this.lastShootTime = currentTime;
            }
        }
    }
    
    attack(tanks, gameMap, currentTime) {
        if (!this.targetEnemy || !this.targetEnemy.isAlive) {
            this.state = 'patrol';
            return;
        }
        
        const dx = this.targetEnemy.x - this.tank.x;
        const dy = this.targetEnemy.y - this.tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        let targetAngle;
        if (Math.abs(dx) > Math.abs(dy)) {
            targetAngle = dx > 0 ? 0 : 180;
        } else {
            targetAngle = dy > 0 ? 90 : 270;
        }
        this.tank.angle = targetAngle;
        
        const idealDistance = 100 + Math.random() * 50;
        if (distance > idealDistance + 30) {
            const direction = { x: dx / distance, y: dy / distance };
            this.moveInDirection(direction, gameMap);
        } else if (distance < idealDistance - 30) {
            const direction = { x: -dx / distance, y: -dy / distance };
            this.moveInDirection(direction, gameMap);
        } else {
            if (Math.random() < 0.3) {
                const strafeDir = Math.random() < 0.5 ? 1 : -1;
                const strafeAngle = this.tank.angle + 90 * strafeDir;
                const direction = {
                    x: Math.cos(strafeAngle * Math.PI / 180),
                    y: Math.sin(strafeAngle * Math.PI / 180)
                };
                this.moveInDirection(direction, gameMap);
            }
        }
        
        if (currentTime - this.lastShootTime >= AI_CONFIG.SHOOT_INTERVAL * 0.8) {
            const newBullets = this.tank.shoot(currentTime);
            if (newBullets) {
                this.pendingBullets.push(...newBullets);
            }
            this.lastShootTime = currentTime;
        }
    }
    
    evade(gameMap, currentTime) {
        if (!this.targetEnemy) {
            this.state = 'patrol';
            return;
        }
        
        const dx = this.tank.x - this.targetEnemy.x;
        const dy = this.tank.y - this.targetEnemy.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 350) {
            const direction = { x: dx / distance, y: dy / distance };
            this.moveInDirection(direction, gameMap);
        } else {
            this.state = 'patrol';
        }
    }
    
    collectItem(gameMap, currentTime) {
        if (!this.targetItem || !this.targetItem.active) {
            this.state = 'patrol';
            this.targetItem = null;
            return;
        }
        
        const dx = this.targetItem.x - this.tank.x;
        const dy = this.targetItem.y - this.tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 30) {
            this.state = 'patrol';
            this.targetItem = null;
        } else {
            const direction = { x: dx / distance, y: dy / distance };
            this.moveInDirection(direction, gameMap);
        }
    }
    
    defend(gameMap, currentTime) {
        const centerX = gameMap.width / 2;
        const centerY = gameMap.height / 2;
        
        const dx = centerX - this.tank.x;
        const dy = centerY - this.tank.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance > 100) {
            const direction = { x: dx / distance, y: dy / distance };
            this.moveInDirection(direction, gameMap);
        } else {
            this.tank.angle = (this.tank.angle + 45) % 360;
        }
    }
    
    wander(gameMap, currentTime) {
        if (currentTime - this.wanderChangeTime > 2000 + Math.random() * 2000) {
            this.wanderDirection = this.getRandomDirection();
            this.wanderChangeTime = currentTime;
        }
        
        this.moveInDirection(this.wanderDirection, gameMap);
    }
    
    tryRandomShoot(currentTime) {
        if (currentTime - this.lastRandomShootTime < this.randomShootInterval) return;
        
        if (Math.random() < 0.3) {
            const angles = [0, 90, 180, 270];
            const randomAngle = angles[Math.floor(Math.random() * angles.length)];
            this.tank.angle = randomAngle;
            
            const newBullets = this.tank.shoot(currentTime);
            if (newBullets) {
                this.pendingBullets.push(...newBullets);
            }
        }
        
        this.lastRandomShootTime = currentTime;
        this.randomShootInterval = 2000 + Math.random() * 4000;
    }
    
    moveInDirection(direction, gameMap) {
        let moveX = 0;
        let moveY = 0;
        
        if (Math.abs(direction.x) > Math.abs(direction.y)) {
            moveX = direction.x > 0 ? 1 : -1;
        } else {
            moveY = direction.y > 0 ? 1 : -1;
        }
        
        let targetAngle;
        if (moveX !== 0) {
            targetAngle = moveX > 0 ? 0 : 180;
        } else {
            targetAngle = moveY > 0 ? 90 : 270;
        }
        this.tank.angle = targetAngle;
        
        const newX = this.tank.x + moveX * this.tank.speed;
        const newY = this.tank.y + moveY * this.tank.speed;
        
        if (this.tank.canMoveTo(newX, newY, gameMap)) {
            this.tank.x = newX;
            this.tank.y = newY;
        } else if (this.tank.canMoveTo(newX, this.tank.y, gameMap)) {
            this.tank.x = newX;
        } else if (this.tank.canMoveTo(this.tank.x, newY, gameMap)) {
            this.tank.y = newY;
        } else {
            this.wanderDirection = this.getRandomDirection();
            this.explorationTarget = this.getRandomExplorationTarget(gameMap);
        }
    }
    
    checkStuck() {
        const dx = this.tank.x - this.lastPosition.x;
        const dy = this.tank.y - this.lastPosition.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 1) {
            this.stuckCounter++;
            if (this.stuckCounter >= AI_CONFIG.STUCK_THRESHOLD * 0.5) {
                this.wanderDirection = this.getRandomDirection();
                this.explorationTarget = this.getRandomExplorationTarget(null);
                this.patrolPoints = [];
                this.stuckCounter = 0;
            }
        } else {
            this.stuckCounter = 0;
        }
        
        this.lastPosition.x = this.tank.x;
        this.lastPosition.y = this.tank.y;
    }
    
    getDistance(target) {
        const dx = target.x - this.tank.x;
        const dy = target.y - this.tank.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    getAngleDifference(angle1, angle2) {
        let diff = angle2 - angle1;
        while (diff > 180) diff -= 360;
        while (diff < -180) diff += 360;
        return diff;
    }
    
    getRandomDirection() {
        const directions = [
            { x: 1, y: 0 },
            { x: -1, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: -1 }
        ];
        return directions[Math.floor(Math.random() * directions.length)];
    }
}
