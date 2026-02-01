// ===== 游戏配置常量 =====
const CONFIG = {
    GRID_SIZE: 20,
    GRID_WIDTH: 30,
    GRID_HEIGHT: 30,
    CANVAS_WIDTH: 600,
    CANVAS_HEIGHT: 600,
    INITIAL_SNAKE_LENGTH: 3,
    SPEEDS: {
        easy: 200,
        medium: 133,
        hard: 80
    },
    THEMES: {
        classic: {
            background: '#1a1a1a',
            grid: '#2a2a2a',
            snakeHead: '#4CAF50',
            snakeBody: '#66BB6A',
            food: '#FF5252',
            specialFood: '#FFD700'
        },
        neon: {
            background: '#0a0a0a',
            grid: '#1a1a1a',
            snakeHead: '#00f7ff',
            snakeBody: '#0077ff',
            food: '#ff00ff',
            specialFood: '#00ff00'
        },
        dark: {
            background: '#1a1a2e',
            grid: '#16213e',
            snakeHead: '#eee',
            snakeBody: '#888',
            food: '#f39c12',
            specialFood: '#e74c3c'
        }
    },
    ACHIEVEMENTS: [
        { id: 'firstBlood', name: '首次得分', icon: '🎯', threshold: 10 },
        { id: 'growing', name: '渐入佳境', icon: '🌱', threshold: 50 },
        { id: 'skilled', name: '技艺精湛', icon: '⭐', threshold: 100 },
        { id: 'master', name: '蛇王', icon: '👑', threshold: 200 },
        { id: 'legend', name: '传奇', icon: '🏆', threshold: 500 }
    ]
};

// ===== 游戏状态 =====
class GameState {
    constructor() {
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.gameState = 'playing'; // playing, paused, gameOver
        this.difficulty = 'medium';
        this.theme = 'classic';
        this.soundEnabled = true;
        this.gameTime = 0;
        this.gameStartTime = Date.now();
    }

    loadHighScore() {
        const saved = localStorage.getItem('snakeGameData');
        if (saved) {
            const data = JSON.parse(saved);
            return data.highScore || 0;
        }
        return 0;
    }

    saveHighScore() {
        const data = {
            highScore: this.highScore,
            settings: {
                difficulty: this.difficulty,
                theme: this.theme,
                soundEnabled: this.soundEnabled
            },
            achievements: this.getUnlockedAchievements()
        };
        localStorage.setItem('snakeGameData', JSON.stringify(data));
    }

    getUnlockedAchievements() {
        return CONFIG.ACHIEVEMENTS
            .filter(achievement => this.highScore >= achievement.threshold)
            .map(a => a.id);
    }

    updateScore(points) {
        this.score += points;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
        }
    }

    updateGameTime() {
        if (this.gameState === 'playing') {
            this.gameTime = Math.floor((Date.now() - this.gameStartTime) / 1000);
        }
    }
}

// ===== 蛇类 =====
class Snake {
    constructor() {
        this.reset();
    }

    reset() {
        const startX = Math.floor(CONFIG.GRID_WIDTH / 2);
        const startY = Math.floor(CONFIG.GRID_HEIGHT / 2);
        this.body = [];
        for (let i = 0; i < CONFIG.INITIAL_SNAKE_LENGTH; i++) {
            this.body.push({ x: startX - i, y: startY });
        }
        this.direction = 'right';
        this.nextDirection = 'right';
    }

    move() {
        this.direction = this.nextDirection;
        const head = { ...this.body[0] };

        switch (this.direction) {
            case 'up':
                head.y--;
                break;
            case 'down':
                head.y++;
                break;
            case 'left':
                head.x--;
                break;
            case 'right':
                head.x++;
                break;
        }

        this.body.unshift(head);
        return this.body.pop();
    }

    grow() {
        const tail = this.body[this.body.length - 1];
        this.body.push({ ...tail });
    }

    changeDirection(newDir) {
        const opposite = {
            'up': 'down',
            'down': 'up',
            'left': 'right',
            'right': 'left'
        };

        if (newDir !== opposite[this.direction]) {
            this.nextDirection = newDir;
        }
    }

    checkWallCollision() {
        const head = this.body[0];
        return head.x < 0 || head.x >= CONFIG.GRID_WIDTH ||
               head.y < 0 || head.y >= CONFIG.GRID_HEIGHT;
    }

    checkSelfCollision() {
        const head = this.body[0];
        for (let i = 1; i < this.body.length; i++) {
            if (head.x === this.body[i].x && head.y === this.body[i].y) {
                return true;
            }
        }
        return false;
    }

    getHead() {
        return this.body[0];
    }
}

// ===== 食物类 =====
class Food {
    constructor() {
        this.position = { x: 0, y: 0 };
        this.isSpecial = false;
    }

    generate(snake) {
        let position;
        let attempts = 0;
        const maxAttempts = 100;

        do {
            position = {
                x: Math.floor(Math.random() * (CONFIG.GRID_WIDTH - 2)) + 1,
                y: Math.floor(Math.random() * (CONFIG.GRID_HEIGHT - 2)) + 1
            };
            attempts++;
        } while (this.isPositionOnSnake(position, snake) && attempts < maxAttempts);

        this.position = position;
        this.isSpecial = Math.random() < 0.1; // 10% 概率特殊食物
    }

    isPositionOnSnake(pos, snake) {
        return snake.body.some(segment => segment.x === pos.x && segment.y === pos.y);
    }
}

// ===== 粒子系统 =====
class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    emit(x, y, color) {
        for (let i = 0; i < 10; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                life: 1.0,
                color: color
            });
        }
    }

    update() {
        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.2; // 重力
            p.life -= 0.02;
            return p.life > 0;
        });
    }

    render(ctx) {
        this.particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
            ctx.restore();
        });
    }
}

// ===== 音效管理器 =====
class SoundManager {
    constructor() {
        this.enabled = true;
        this.context = null;
        this.initAudioContext();
    }

    initAudioContext() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.context = new AudioContext();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    playEatSound() {
        if (!this.enabled || !this.context) return;

        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.context.destination);

        oscillator.frequency.value = 800;
        oscillator.type = 'sine';

        gainNode.gain.setValueAtTime(0.3, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.1);

        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + 0.1);
    }

    playGameOverSound() {
        if (!this.enabled || !this.context) return;

        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.context.destination);

        oscillator.frequency.setValueAtTime(400, this.context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, this.context.currentTime + 0.5);
        oscillator.type = 'sawtooth';

        gainNode.gain.setValueAtTime(0.3, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.5);

        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + 0.5);
    }

    toggle() {
        this.enabled = !this.enabled;
    }
}

// ===== 游戏主类 =====
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.state = new GameState();
        this.snake = new Snake();
        this.food = new Food();
        this.particles = new ParticleSystem();
        this.soundManager = new SoundManager();
        this.gameLoop = null;

        this.setupCanvas();
        this.loadSettings();
        this.attachEventListeners();
        this.initAchievements();
        this.start();
    }

    setupCanvas() {
        this.canvas.width = CONFIG.CANVAS_WIDTH;
        this.canvas.height = CONFIG.CANVAS_HEIGHT;
    }

    loadSettings() {
        const saved = localStorage.getItem('snakeGameData');
        if (saved) {
            const data = JSON.parse(saved);
            if (data.settings) {
                this.state.difficulty = data.settings.difficulty || 'medium';
                this.state.theme = data.settings.theme || 'classic';
                this.state.soundEnabled = data.settings.soundEnabled !== false;
                this.soundManager.enabled = this.state.soundEnabled;
                this.applyTheme(this.state.theme);
                this.updateDifficultyButtons();
                this.updateThemeButtons();
                this.updateSoundButton();
            }
        }
    }

    attachEventListeners() {
        // 键盘控制
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));

        // 难度选择
        document.querySelectorAll('[data-difficulty]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.changeDifficulty(e.target.dataset.difficulty);
            });
        });

        // 主题选择
        document.querySelectorAll('[data-theme]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.changeTheme(e.target.dataset.theme);
            });
        });

        // 音效开关
        document.getElementById('soundToggle').addEventListener('click', () => {
            this.toggleSound();
        });

        // 暂停按钮
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });

        // 重新开始按钮
        document.getElementById('newGameBtn').addEventListener('click', () => {
            this.restart();
        });

        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restart();
        });
    }

    handleKeyPress(e) {
        // 防止方向键滚动页面
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
        }

        if (this.state.gameState === 'gameOver' && e.key === 'Enter') {
            this.restart();
            return;
        }

        if (e.key === ' ') {
            this.togglePause();
            return;
        }

        if (this.state.gameState !== 'playing') return;

        const keyMap = {
            'ArrowUp': 'up',
            'ArrowDown': 'down',
            'ArrowLeft': 'left',
            'ArrowRight': 'right'
        };

        if (keyMap[e.key]) {
            this.snake.changeDirection(keyMap[e.key]);
        }
    }

    start() {
        this.food.generate(this.snake);
        this.updateUI();
        this.gameLoop = setInterval(() => this.update(), CONFIG.SPEEDS[this.state.difficulty]);
    }

    update() {
        if (this.state.gameState !== 'playing') return;

        // 更新游戏时间
        this.state.updateGameTime();

        // 移动蛇
        this.snake.move();

        // 检查碰撞
        if (this.snake.checkWallCollision() || this.snake.checkSelfCollision()) {
            this.gameOver();
            return;
        }

        // 检查是否吃到食物
        const head = this.snake.getHead();
        if (head.x === this.food.position.x && head.y === this.food.position.y) {
            this.eatFood();
        }

        // 更新粒子
        this.particles.update();

        // 渲染
        this.render();
        this.updateUI();
    }

    eatFood() {
        // 增长蛇身
        this.snake.grow();

        // 增加分数
        const points = this.food.isSpecial ? 20 : 10;
        this.state.updateScore(points);

        // 播放音效
        this.soundManager.playEatSound();

        // 生成粒子特效
        const theme = CONFIG.THEMES[this.state.theme];
        const foodColor = this.food.isSpecial ? theme.specialFood : theme.food;
        const pixelX = this.food.position.x * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
        const pixelY = this.food.position.y * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
        this.particles.emit(pixelX, pixelY, foodColor);

        // 生成新食物
        this.food.generate(this.snake);

        // 检查成就
        this.checkAchievements();

        // 添加分数动画
        document.getElementById('score').classList.add('score-animation');
        setTimeout(() => {
            document.getElementById('score').classList.remove('score-animation');
        }, 300);
    }

    render() {
        const theme = CONFIG.THEMES[this.state.theme];

        // 清空画布
        this.ctx.fillStyle = theme.background;
        this.ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

        // 绘制网格
        this.drawGrid(theme);

        // 绘制食物
        this.drawFood(theme);

        // 绘制蛇
        this.drawSnake(theme);

        // 绘制粒子
        this.particles.render(this.ctx);
    }

    drawGrid(theme) {
        this.ctx.strokeStyle = theme.grid;
        this.ctx.lineWidth = 1;

        for (let x = 0; x <= CONFIG.GRID_WIDTH; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * CONFIG.GRID_SIZE, 0);
            this.ctx.lineTo(x * CONFIG.GRID_SIZE, CONFIG.CANVAS_HEIGHT);
            this.ctx.stroke();
        }

        for (let y = 0; y <= CONFIG.GRID_HEIGHT; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * CONFIG.GRID_SIZE);
            this.ctx.lineTo(CONFIG.CANVAS_WIDTH, y * CONFIG.GRID_SIZE);
            this.ctx.stroke();
        }
    }

    drawFood(theme) {
        const x = this.food.position.x * CONFIG.GRID_SIZE;
        const y = this.food.position.y * CONFIG.GRID_SIZE;
        const color = this.food.isSpecial ? theme.specialFood : theme.food;

        // 绘制发光效果
        if (this.food.isSpecial) {
            const gradient = this.ctx.createRadialGradient(
                x + CONFIG.GRID_SIZE / 2,
                y + CONFIG.GRID_SIZE / 2,
                CONFIG.GRID_SIZE / 4,
                x + CONFIG.GRID_SIZE / 2,
                y + CONFIG.GRID_SIZE / 2,
                CONFIG.GRID_SIZE
            );
            gradient.addColorStop(0, color);
            gradient.addColorStop(1, 'transparent');
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(x - CONFIG.GRID_SIZE / 2, y - CONFIG.GRID_SIZE / 2, CONFIG.GRID_SIZE * 2, CONFIG.GRID_SIZE * 2);
        }

        // 绘制食物
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(
            x + CONFIG.GRID_SIZE / 2,
            y + CONFIG.GRID_SIZE / 2,
            CONFIG.GRID_SIZE / 2 - 2,
            0,
            Math.PI * 2
        );
        this.ctx.fill();
    }

    drawSnake(theme) {
        this.snake.body.forEach((segment, index) => {
            const x = segment.x * CONFIG.GRID_SIZE;
            const y = segment.y * CONFIG.GRID_SIZE;

            // 渐变色效果
            const ratio = index / this.snake.body.length;
            const gradient = this.ctx.createLinearGradient(x, y, x + CONFIG.GRID_SIZE, y + CONFIG.GRID_SIZE);

            if (index === 0) {
                // 蛇头
                gradient.addColorStop(0, theme.snakeHead);
                gradient.addColorStop(1, theme.snakeBody);
            } else {
                // 蛇身
                const alpha = 1 - ratio * 0.5;
                gradient.addColorStop(0, theme.snakeBody);
                gradient.addColorStop(1, theme.snakeBody + Math.floor(alpha * 100));
            }

            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(x + 1, y + 1, CONFIG.GRID_SIZE - 2, CONFIG.GRID_SIZE - 2);

            // 蛇头眼睛
            if (index === 0) {
                this.ctx.fillStyle = '#fff';
                const eyeSize = 3;
                const eyeOffset = 5;

                if (this.snake.direction === 'right' || this.snake.direction === 'left') {
                    this.ctx.fillRect(x + eyeOffset, y + eyeOffset, eyeSize, eyeSize);
                    this.ctx.fillRect(x + eyeOffset, y + CONFIG.GRID_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
                } else {
                    this.ctx.fillRect(x + eyeOffset, y + eyeOffset, eyeSize, eyeSize);
                    this.ctx.fillRect(x + CONFIG.GRID_SIZE - eyeOffset - eyeSize, y + eyeOffset, eyeSize, eyeSize);
                }
            }
        });
    }

    updateUI() {
        document.getElementById('score').textContent = this.state.score;
        document.getElementById('highScore').textContent = this.state.highScore;
        document.getElementById('length').textContent = this.snake.body.length;

        const minutes = Math.floor(this.state.gameTime / 60);
        const seconds = this.state.gameTime % 60;
        document.getElementById('time').textContent =
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    togglePause() {
        if (this.state.gameState === 'gameOver') return;

        if (this.state.gameState === 'playing') {
            this.state.gameState = 'paused';
            document.getElementById('pauseOverlay').classList.remove('hidden');
            document.getElementById('pauseBtn').innerHTML = '▶️ 继续';
        } else {
            this.state.gameState = 'playing';
            this.state.gameStartTime = Date.now() - this.state.gameTime * 1000;
            document.getElementById('pauseOverlay').classList.add('hidden');
            document.getElementById('pauseBtn').innerHTML = '⏸️ 暂停';
        }
    }

    gameOver() {
        this.state.gameState = 'gameOver';
        this.soundManager.playGameOverSound();

        // 显示游戏结束界面
        document.getElementById('finalScore').textContent = this.state.score;
        document.getElementById('finalHighScore').textContent = this.state.highScore;
        document.getElementById('gameOverOverlay').classList.remove('hidden');

        // 添加震动效果
        this.canvas.parentElement.classList.add('shake-animation');
        setTimeout(() => {
            this.canvas.parentElement.classList.remove('shake-animation');
        }, 300);
    }

    restart() {
        // 清除旧的游戏循环
        if (this.gameLoop) {
            clearInterval(this.gameLoop);
        }

        // 重置状态
        this.state.score = 0;
        this.state.gameState = 'playing';
        this.state.gameTime = 0;
        this.state.gameStartTime = Date.now();
        this.snake.reset();
        this.food.generate(this.snake);
        this.particles.particles = [];

        // 隐藏遮罩
        document.getElementById('gameOverOverlay').classList.add('hidden');
        document.getElementById('pauseOverlay').classList.add('hidden');
        document.getElementById('pauseBtn').innerHTML = '⏸️ 暂停';

        // 重新开始游戏循环
        this.start();
    }

    changeDifficulty(difficulty) {
        this.state.difficulty = difficulty;
        this.state.saveHighScore();
        this.updateDifficultyButtons();

        // 重启游戏循环
        if (this.gameLoop) {
            clearInterval(this.gameLoop);
        }
        this.gameLoop = setInterval(() => this.update(), CONFIG.SPEEDS[this.state.difficulty]);
    }

    updateDifficultyButtons() {
        document.querySelectorAll('[data-difficulty]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === this.state.difficulty);
        });
    }

    changeTheme(theme) {
        this.state.theme = theme;
        this.state.saveHighScore();
        this.applyTheme(theme);
        this.updateThemeButtons();
    }

    applyTheme(theme) {
        document.body.className = `theme-${theme}`;
    }

    updateThemeButtons() {
        document.querySelectorAll('[data-theme]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === this.state.theme);
        });
    }

    toggleSound() {
        this.soundManager.toggle();
        this.state.soundEnabled = this.soundManager.enabled;
        this.state.saveHighScore();
        this.updateSoundButton();
    }

    updateSoundButton() {
        const btn = document.getElementById('soundToggle');
        btn.classList.toggle('active', this.soundManager.enabled);
    }

    initAchievements() {
        const grid = document.getElementById('achievementsGrid');
        const unlocked = this.state.getUnlockedAchievements();

        CONFIG.ACHIEVEMENTS.forEach(achievement => {
            const badge = document.createElement('div');
            badge.className = 'achievement-badge';
            if (unlocked.includes(achievement.id)) {
                badge.classList.add('unlocked');
            }
            badge.innerHTML = `
                <div class="achievement-icon">${achievement.icon}</div>
                <div class="achievement-name">${achievement.name}</div>
            `;
            badge.title = `达到 ${achievement.threshold} 分解锁`;
            grid.appendChild(badge);
        });
    }

    checkAchievements() {
        const grid = document.getElementById('achievementsGrid');
        const badges = grid.querySelectorAll('.achievement-badge');

        CONFIG.ACHIEVEMENTS.forEach((achievement, index) => {
            if (this.state.score >= achievement.threshold) {
                badges[index].classList.add('unlocked');
            }
        });
    }
}

// ===== 游戏启动 =====
window.addEventListener('DOMContentLoaded', () => {
    new Game();
});
