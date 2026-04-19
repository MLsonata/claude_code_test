const GAME_CONFIG = {
    CANVAS_WIDTH: 1200,
    CANVAS_HEIGHT: 800,
    FPS: 60,
    GAME_DURATION: 300,
    SYNC_RATE: 20
};

const TANK_CONFIG = {
    SIZE: 40,
    SPEED: 3,
    ROTATION_SPEED: 5,
    SHOOT_COOLDOWN: 500,
    INITIAL_LIVES: 3,
    MAX_LIVES: 5,
    INVINCIBLE_TIME: 2000,
    RESPAWN_DELAY: 1000
};

const BULLET_CONFIG = {
    SIZE: 8,
    SPEED: 8,
    MAX_DISTANCE: 600
};

const ITEM_CONFIG = {
    SPAWN_INTERVAL: 15000,
    MAX_ITEMS: 3,
    EXIST_TIME: 10000,
    TYPES: {
        HEALTH: {
            name: '生命恢复',
            color: '#48bb78',
            duration: 0,
            effect: 'health'
        },
        RAPID_FIRE: {
            name: '快速射击',
            color: '#ed8936',
            duration: 8000,
            effect: 'rapidFire'
        },
        SHIELD: {
            name: '护盾',
            color: '#4299e1',
            duration: 3000,
            effect: 'shield'
        },
        SPREAD_SHOT: {
            name: '散弹',
            color: '#9f7aea',
            duration: 10000,
            effect: 'spreadShot'
        },
        MINE: {
            name: '地雷',
            color: '#f56565',
            duration: 0,
            effect: 'mine'
        },
        STEALTH: {
            name: '隐形',
            color: '#a0aec0',
            duration: 5000,
            effect: 'stealth'
        }
    }
};

const PLAYER_COLORS = ['#3182ce', '#e53e3e', '#d69e2e', '#38a169'];
const PLAYER_NAMES = ['玩家1', '玩家2', '玩家3', '玩家4'];

const CONTROLS = [
    { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', shoot: 'Space' },
    { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', shoot: 'Enter' },
    { up: 'KeyI', down: 'KeyK', left: 'KeyJ', right: 'KeyL', shoot: 'KeyP' },
    { up: 'Numpad8', down: 'Numpad5', left: 'Numpad4', right: 'Numpad6', shoot: 'Numpad0' }
];

const TILE_TYPES = {
    EMPTY: 0,
    BRICK: 1,
    STEEL: 2,
    WATER: 3,
    GRASS: 4,
    ICE: 5,
    CONVEYOR_LEFT: 6,
    CONVEYOR_RIGHT: 7,
    CONVEYOR_UP: 8,
    CONVEYOR_DOWN: 9,
    DANGER: 10
};

const TILE_SIZE = 40;

const AI_CONFIG = {
    SHOOT_ACCURACY: 0.3,
    SHOOT_INTERVAL: 500,
    REACTION_DELAY: 300,
    STUCK_THRESHOLD: 60,
    STATE_UPDATE_INTERVAL: 1000
};

const NETWORK_CONFIG = {
    RECONNECT_TIMEOUT: 30000,
    HEARTBEAT_INTERVAL: 5000
};

const SOUND_CONFIG = {
    ENABLED: true,
    VOLUME: 0.5
};
