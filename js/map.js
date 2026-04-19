class GameMap {
    constructor(type = 'classic') {
        this.type = type;
        this.width = GAME_CONFIG.CANVAS_WIDTH;
        this.height = GAME_CONFIG.CANVAS_HEIGHT;
        this.tileSize = TILE_SIZE;
        this.cols = Math.floor(this.width / this.tileSize);
        this.rows = Math.floor(this.height / this.tileSize);
        this.tiles = [];
        this.spawnPoints = [];
        this.specialEffects = {
            ice: false,
            conveyor: []
        };
        
        this.loadMap(type);
    }
    
    loadMap(type) {
        this.type = type;
        this.tiles = [];
        this.spawnPoints = [];
        this.specialEffects = { ice: false, conveyor: [] };
        
        for (let row = 0; row < this.rows; row++) {
            this.tiles[row] = [];
            for (let col = 0; col < this.cols; col++) {
                this.tiles[row][col] = TILE_TYPES.EMPTY;
            }
        }
        
        switch (type) {
            case 'classic':
                this.generateClassicMap();
                break;
            case 'maze':
                this.generateMazeMap();
                break;
            case 'open':
                this.generateOpenMap();
                break;
            case 'factory':
                this.generateFactoryMap();
                break;
            case 'snow':
                this.generateSnowMap();
                break;
            default:
                this.generateClassicMap();
        }
        
        this.setSpawnPoints();
    }
    
    generateClassicMap() {
        const centerCol = Math.floor(this.cols / 2);
        const centerRow = Math.floor(this.rows / 2);
        
        for (let i = -2; i <= 2; i++) {
            for (let j = -2; j <= 2; j++) {
                if (Math.abs(i) + Math.abs(j) <= 3) {
                    const row = centerRow + i;
                    const col = centerCol + j;
                    if (this.isValidTile(row, col)) {
                        this.tiles[row][col] = TILE_TYPES.BRICK;
                    }
                }
            }
        }
        
        this.addCornerStructures();
        this.addRandomBricks(30);
    }
    
    generateMazeMap() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (row === 0 || row === this.rows - 1 || col === 0 || col === this.cols - 1) {
                    this.tiles[row][col] = TILE_TYPES.STEEL;
                }
            }
        }
        
        const wallPatterns = [
            { startRow: 2, startCol: 2, length: 8, direction: 'horizontal' },
            { startRow: 2, startCol: this.cols - 10, length: 8, direction: 'horizontal' },
            { startRow: this.rows - 4, startCol: 2, length: 8, direction: 'horizontal' },
            { startRow: this.rows - 4, startCol: this.cols - 10, length: 8, direction: 'horizontal' },
            { startRow: 4, startCol: 4, length: 10, direction: 'vertical' },
            { startRow: 4, startCol: this.cols - 6, length: 10, direction: 'vertical' },
            { startRow: Math.floor(this.rows / 2) - 3, startCol: Math.floor(this.cols / 2) - 4, length: 8, direction: 'horizontal' },
            { startRow: Math.floor(this.rows / 2) + 2, startCol: Math.floor(this.cols / 2) - 4, length: 8, direction: 'horizontal' }
        ];
        
        wallPatterns.forEach(pattern => {
            for (let i = 0; i < pattern.length; i++) {
                let row = pattern.startRow;
                let col = pattern.startCol;
                
                if (pattern.direction === 'horizontal') {
                    col += i;
                } else {
                    row += i;
                }
                
                if (this.isValidTile(row, col)) {
                    this.tiles[row][col] = TILE_TYPES.BRICK;
                }
            }
        });
        
        this.addRandomBricks(20);
    }
    
    generateOpenMap() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (row === 0 || row === this.rows - 1 || col === 0 || col === this.cols - 1) {
                    this.tiles[row][col] = TILE_TYPES.STEEL;
                }
            }
        }
        
        this.addRandomBricks(10);
    }
    
    generateFactoryMap() {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (row === 0 || row === this.rows - 1 || col === 0 || col === this.cols - 1) {
                    this.tiles[row][col] = TILE_TYPES.STEEL;
                }
            }
        }
        
        const boxPositions = [
            { row: 4, col: 4, width: 3, height: 3 },
            { row: 4, col: this.cols - 7, width: 3, height: 3 },
            { row: this.rows - 7, col: 4, width: 3, height: 3 },
            { row: this.rows - 7, col: this.cols - 7, width: 3, height: 3 },
            { row: Math.floor(this.rows / 2) - 2, col: Math.floor(this.cols / 2) - 2, width: 4, height: 4 }
        ];
        
        boxPositions.forEach(box => {
            for (let r = 0; r < box.height; r++) {
                for (let c = 0; c < box.width; c++) {
                    const row = box.row + r;
                    const col = box.col + c;
                    if (this.isValidTile(row, col)) {
                        this.tiles[row][col] = TILE_TYPES.STEEL;
                    }
                }
            }
        });
        
        const conveyorRow = Math.floor(this.rows / 2);
        for (let col = 5; col < this.cols - 5; col++) {
            if (col < Math.floor(this.cols / 2) - 3 || col > Math.floor(this.cols / 2) + 3) {
                this.tiles[conveyorRow][col] = TILE_TYPES.CONVEYOR_RIGHT;
                this.specialEffects.conveyor.push({ row: conveyorRow, col: col, direction: 'right' });
            }
        }
        
        const dangerRow = Math.floor(this.rows / 2);
        const dangerColStart = Math.floor(this.cols / 2) - 2;
        const dangerColEnd = Math.floor(this.cols / 2) + 2;
        for (let col = dangerColStart; col <= dangerColEnd; col++) {
            this.tiles[dangerRow][col] = TILE_TYPES.DANGER;
        }
        
        this.addRandomBricks(15);
    }
    
    generateSnowMap() {
        this.specialEffects.ice = true;
        
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (row === 0 || row === this.rows - 1 || col === 0 || col === this.cols - 1) {
                    this.tiles[row][col] = TILE_TYPES.STEEL;
                } else if (Math.random() < 0.1) {
                    this.tiles[row][col] = TILE_TYPES.ICE;
                }
            }
        }
        
        this.addCornerStructures();
        this.addRandomBricks(25);
    }
    
    addCornerStructures() {
        const cornerSize = 3;
        const corners = [
            { startRow: 2, startCol: 2 },
            { startRow: 2, startCol: this.cols - 2 - cornerSize },
            { startRow: this.rows - 2 - cornerSize, startCol: 2 },
            { startRow: this.rows - 2 - cornerSize, startCol: this.cols - 2 - cornerSize }
        ];
        
        corners.forEach(corner => {
            for (let r = 0; r < cornerSize; r++) {
                for (let c = 0; c < cornerSize; c++) {
                    if (r === 0 || r === cornerSize - 1 || c === 0 || c === cornerSize - 1) {
                        const row = corner.startRow + r;
                        const col = corner.startCol + c;
                        if (this.isValidTile(row, col)) {
                            this.tiles[row][col] = TILE_TYPES.BRICK;
                        }
                    }
                }
            }
        });
    }
    
    addRandomBricks(count) {
        let added = 0;
        const maxAttempts = count * 10;
        let attempts = 0;
        
        while (added < count && attempts < maxAttempts) {
            const row = Math.floor(Math.random() * (this.rows - 4)) + 2;
            const col = Math.floor(Math.random() * (this.cols - 4)) + 2;
            
            if (this.tiles[row][col] === TILE_TYPES.EMPTY && !this.isNearSpawnPoint(row, col)) {
                this.tiles[row][col] = TILE_TYPES.BRICK;
                added++;
            }
            attempts++;
        }
    }
    
    setSpawnPoints() {
        this.spawnPoints = [
            { x: this.tileSize * 2, y: this.tileSize * 2 },
            { x: this.width - this.tileSize * 3, y: this.tileSize * 2 },
            { x: this.tileSize * 2, y: this.height - this.tileSize * 3 },
            { x: this.width - this.tileSize * 3, y: this.height - this.tileSize * 3 }
        ];
        
        this.clearSpawnAreas();
    }
    
    clearSpawnAreas() {
        for (const spawn of this.spawnPoints) {
            const centerCol = Math.floor(spawn.x / this.tileSize);
            const centerRow = Math.floor(spawn.y / this.tileSize);
            
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const row = centerRow + dr;
                    const col = centerCol + dc;
                    if (this.isValidTile(row, col)) {
                        this.tiles[row][col] = TILE_TYPES.EMPTY;
                    }
                }
            }
        }
    }
    
    isNearSpawnPoint(row, col) {
        const minDistance = 3;
        for (const spawn of this.spawnPoints) {
            const spawnCol = Math.floor(spawn.x / this.tileSize);
            const spawnRow = Math.floor(spawn.y / this.tileSize);
            if (Math.abs(row - spawnRow) < minDistance && Math.abs(col - spawnCol) < minDistance) {
                return true;
            }
        }
        return false;
    }
    
    isValidTile(row, col) {
        return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    }
    
    getTileAt(x, y) {
        const col = Math.floor(x / this.tileSize);
        const row = Math.floor(y / this.tileSize);
        
        if (this.isValidTile(row, col)) {
            return this.tiles[row][col];
        }
        return TILE_TYPES.STEEL;
    }
    
    isWalkable(x, y) {
        const tile = this.getTileAt(x, y);
        return tile === TILE_TYPES.EMPTY || 
               tile === TILE_TYPES.GRASS || 
               tile === TILE_TYPES.ICE ||
               tile === TILE_TYPES.CONVEYOR_LEFT ||
               tile === TILE_TYPES.CONVEYOR_RIGHT ||
               tile === TILE_TYPES.CONVEYOR_UP ||
               tile === TILE_TYPES.CONVEYOR_DOWN;
    }
    
    isBulletBlocking(x, y) {
        const tile = this.getTileAt(x, y);
        return tile === TILE_TYPES.BRICK || 
               tile === TILE_TYPES.STEEL || 
               tile === TILE_TYPES.WATER;
    }
    
    isDestructible(x, y) {
        const tile = this.getTileAt(x, y);
        return tile === TILE_TYPES.BRICK;
    }
    
    destroyTile(x, y) {
        const col = Math.floor(x / this.tileSize);
        const row = Math.floor(y / this.tileSize);
        
        if (this.isValidTile(row, col) && this.tiles[row][col] === TILE_TYPES.BRICK) {
            this.tiles[row][col] = TILE_TYPES.EMPTY;
            return true;
        }
        return false;
    }
    
    getConveyorEffect(x, y) {
        const tile = this.getTileAt(x, y);
        switch (tile) {
            case TILE_TYPES.CONVEYOR_LEFT:
                return { dx: -1, dy: 0 };
            case TILE_TYPES.CONVEYOR_RIGHT:
                return { dx: 1, dy: 0 };
            case TILE_TYPES.CONVEYOR_UP:
                return { dx: 0, dy: -1 };
            case TILE_TYPES.CONVEYOR_DOWN:
                return { dx: 0, dy: 1 };
            default:
                return null;
        }
    }
    
    isDangerZone(x, y) {
        return this.getTileAt(x, y) === TILE_TYPES.DANGER;
    }
    
    isIce(x, y) {
        return this.getTileAt(x, y) === TILE_TYPES.ICE || this.specialEffects.ice;
    }
    
    getRandomEmptyPosition() {
        const maxAttempts = 100;
        let attempts = 0;
        
        while (attempts < maxAttempts) {
            const col = Math.floor(Math.random() * (this.cols - 4)) + 2;
            const row = Math.floor(Math.random() * (this.rows - 4)) + 2;
            
            if (this.tiles[row][col] === TILE_TYPES.EMPTY && !this.isNearSpawnPoint(row, col)) {
                return {
                    x: col * this.tileSize + this.tileSize / 2,
                    y: row * this.tileSize + this.tileSize / 2
                };
            }
            attempts++;
        }
        
        return {
            x: this.width / 2,
            y: this.height / 2
        };
    }
    
    render(ctx) {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const x = col * this.tileSize;
                const y = row * this.tileSize;
                const tile = this.tiles[row][col];
                
                this.renderTile(ctx, x, y, tile);
            }
        }
    }
    
    renderTile(ctx, x, y, tile) {
        ctx.fillStyle = this.getTileColor(tile);
        ctx.fillRect(x, y, this.tileSize, this.tileSize);
        
        switch (tile) {
            case TILE_TYPES.BRICK:
                this.renderBrickPattern(ctx, x, y);
                break;
            case TILE_TYPES.STEEL:
                this.renderSteelPattern(ctx, x, y);
                break;
            case TILE_TYPES.WATER:
                this.renderWaterPattern(ctx, x, y);
                break;
            case TILE_TYPES.GRASS:
                this.renderGrassPattern(ctx, x, y);
                break;
            case TILE_TYPES.ICE:
                this.renderIcePattern(ctx, x, y);
                break;
            case TILE_TYPES.CONVEYOR_LEFT:
            case TILE_TYPES.CONVEYOR_RIGHT:
            case TILE_TYPES.CONVEYOR_UP:
            case TILE_TYPES.CONVEYOR_DOWN:
                this.renderConveyorPattern(ctx, x, y, tile);
                break;
            case TILE_TYPES.DANGER:
                this.renderDangerPattern(ctx, x, y);
                break;
        }
    }
    
    getTileColor(tile) {
        switch (tile) {
            case TILE_TYPES.EMPTY:
                return this.type === 'snow' ? '#e8f4f8' : '#2d3748';
            case TILE_TYPES.BRICK:
                return '#a0522d';
            case TILE_TYPES.STEEL:
                return '#718096';
            case TILE_TYPES.WATER:
                return '#4299e1';
            case TILE_TYPES.GRASS:
                return '#48bb78';
            case TILE_TYPES.ICE:
                return '#bee3f8';
            case TILE_TYPES.CONVEYOR_LEFT:
            case TILE_TYPES.CONVEYOR_RIGHT:
            case TILE_TYPES.CONVEYOR_UP:
            case TILE_TYPES.CONVEYOR_DOWN:
                return '#553c9a';
            case TILE_TYPES.DANGER:
                return '#c53030';
            default:
                return '#2d3748';
        }
    }
    
    renderBrickPattern(ctx, x, y) {
        ctx.strokeStyle = '#8b4513';
        ctx.lineWidth = 1;
        
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                const bx = x + j * 10;
                const by = y + i * 10;
                ctx.strokeRect(bx, by, 10, 10);
            }
        }
    }
    
    renderSteelPattern(ctx, x, y) {
        ctx.strokeStyle = '#4a5568';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, this.tileSize - 4, this.tileSize - 4);
        
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 2);
        ctx.lineTo(x + this.tileSize - 2, y + this.tileSize - 2);
        ctx.moveTo(x + this.tileSize - 2, y + 2);
        ctx.lineTo(x + 2, y + this.tileSize - 2);
        ctx.stroke();
    }
    
    renderWaterPattern(ctx, x, y) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        const time = Date.now() / 1000;
        const offset = Math.sin(time * 2 + x / 20) * 2;
        
        for (let i = 0; i < 3; i++) {
            ctx.fillRect(x + 5, y + 10 * i + offset, this.tileSize - 10, 3);
        }
    }
    
    renderGrassPattern(ctx, x, y) {
        ctx.fillStyle = '#38a169';
        for (let i = 0; i < 8; i++) {
            const gx = x + Math.random() * this.tileSize;
            const gy = y + Math.random() * this.tileSize;
            ctx.fillRect(gx, gy, 2, 4);
        }
    }
    
    renderIcePattern(ctx, x, y) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.moveTo(x + 5, y + 5);
        ctx.lineTo(x + 15, y + 5);
        ctx.lineTo(x + 20, y + 15);
        ctx.lineTo(x + 10, y + 20);
        ctx.lineTo(x + 5, y + 15);
        ctx.closePath();
        ctx.fill();
    }
    
    renderConveyorPattern(ctx, x, y, tile) {
        ctx.strokeStyle = '#9f7aea';
        ctx.lineWidth = 2;
        
        const arrowSize = 8;
        const centerX = x + this.tileSize / 2;
        const centerY = y + this.tileSize / 2;
        
        ctx.beginPath();
        switch (tile) {
            case TILE_TYPES.CONVEYOR_LEFT:
                ctx.moveTo(centerX + arrowSize, centerY - arrowSize);
                ctx.lineTo(centerX - arrowSize, centerY);
                ctx.lineTo(centerX + arrowSize, centerY + arrowSize);
                break;
            case TILE_TYPES.CONVEYOR_RIGHT:
                ctx.moveTo(centerX - arrowSize, centerY - arrowSize);
                ctx.lineTo(centerX + arrowSize, centerY);
                ctx.lineTo(centerX - arrowSize, centerY + arrowSize);
                break;
            case TILE_TYPES.CONVEYOR_UP:
                ctx.moveTo(centerX - arrowSize, centerY + arrowSize);
                ctx.lineTo(centerX, centerY - arrowSize);
                ctx.lineTo(centerX + arrowSize, centerY + arrowSize);
                break;
            case TILE_TYPES.CONVEYOR_DOWN:
                ctx.moveTo(centerX - arrowSize, centerY - arrowSize);
                ctx.lineTo(centerX, centerY + arrowSize);
                ctx.lineTo(centerX + arrowSize, centerY - arrowSize);
                break;
        }
        ctx.stroke();
    }
    
    renderDangerPattern(ctx, x, y) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', x + this.tileSize / 2, y + this.tileSize / 2);
    }
}
