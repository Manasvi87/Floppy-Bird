/**
 * Classic Flappy Bird - Full-Screen Vibrant Retro Style
 */
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
// UI Elements
const hud = document.getElementById('hud');
const scoreVal = document.getElementById('score-val');
const bestVal = document.getElementById('best-val');
const startScreen = document.getElementById('start-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const finalScore = document.getElementById('final-score');
const finalBest = document.getElementById('final-best');
// Sound synthesis using Web Audio API
class SoundEffects {
    constructor() {
        this.ctx = null;
    }
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }
    playJump() {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    }
    playScore() {
        this.init();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.setValueAtTime(880.00, now + 0.08); // A5
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
        osc.start();
        osc.stop(now + 0.22);
    }
    playCrash() {
        this.init();
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(60, this.ctx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.18, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.35);
    }
}
const sound = new SoundEffects();
// Game states
const STATE_START = 'start';
const STATE_PLAYING = 'playing';
const STATE_GAMEOVER = 'gameover';
let gameState = STATE_START;
let score = 0;
let highScore = parseInt(localStorage.getItem('neon_flap_highscore') || '0');
// Base reference dimensions for scaling physics consistently
const REF_WIDTH = 800;
const REF_HEIGHT = 600;
let scaleX = 1;
let scaleY = 1;
let scaleRatio = 1;
// Bird setup
const bird = {
    x: 0,
    y: 0,
    radius: 20,
    velocity: 0,
    gravity: 0.35,
    jumpForce: -5.5,
    wingAngle: 0,
    wingSpeed: 0.2,
    
    reset() {
        this.x = canvas.width * 0.28;
        this.y = canvas.height * 0.45;
        this.velocity = 0;
        this.wingAngle = 0;
    },
    update() {
        const actualGravity = this.gravity * scaleRatio;
        const actualJump = this.jumpForce * scaleRatio;
        this.velocity += actualGravity;
        this.y += this.velocity;
        this.wingAngle += this.wingSpeed;
        // Floor / Ceiling collision
        const groundHeight = 80 * scaleRatio;
        if (this.y + this.radius > canvas.height - groundHeight) {
            this.y = canvas.height - groundHeight - this.radius;
            triggerGameOver();
        }
        if (this.y - this.radius < 0) {
            this.y = this.radius;
            this.velocity = 0.5;
        }
    },
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        // Rotation based on flight velocity
        let rotation = Math.min(Math.PI / 3, Math.max(-Math.PI / 8, this.velocity * 0.05));
        ctx.rotate(rotation);
        // Drawing a super cute, bright yellow bird
        const r = this.radius;
        // Main circular yellow body
        ctx.fillStyle = '#fcdc14'; // vibrant yellow
        ctx.strokeStyle = '#543847'; // retro dark outline
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // White belly highlight (semi circle at bottom-left)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, r - 1.5, Math.PI * 0.4, Math.PI * 1.1);
        ctx.lineTo(-r + 6, -3);
        ctx.closePath();
        ctx.fill();
        // Big round cartoon eye
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(r * 0.38, -r * 0.35, r * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pupil
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(r * 0.48, -r * 0.35, r * 0.15, 0, Math.PI * 2);
        ctx.fill();
        // Cute orange beak
        ctx.fillStyle = '#f75a38';
        ctx.beginPath();
        ctx.moveTo(r * 0.7, -r * 0.2);
        ctx.quadraticCurveTo(r * 1.3, -r * 0.1, r * 1.25, r * 0.1);
        ctx.quadraticCurveTo(r * 0.7, r * 0.3, r * 0.65, r * 0.2);
        ctx.lineTo(r * 0.7, -r * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Beak dividing line
        ctx.beginPath();
        ctx.moveTo(r * 0.65, 0);
        ctx.lineTo(r * 1.1, 0.05);
        ctx.stroke();
        // Animated white & orange wing
        ctx.save();
        ctx.translate(-r * 0.3, 0);
        const flapOffset = Math.sin(this.wingAngle) * (r * 0.4);
        
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, flapOffset, r * 0.6, r * 0.45, Math.PI / 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Wing details
        ctx.beginPath();
        ctx.moveTo(-r * 0.2, flapOffset);
        ctx.lineTo(r * 0.2, flapOffset);
        ctx.stroke();
        ctx.restore();
        ctx.restore();
    },
    jump() {
        this.velocity = this.jumpForce * scaleRatio;
        sound.playJump();
    }
};
// Particles (for points and crashes)
let particles = [];
class Particle {
    constructor(x, y, color, vx, vy, size) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.vx = vx * scaleRatio;
        this.vy = vy * scaleRatio;
        this.size = size * scaleRatio;
        this.alpha = 1;
        this.decay = 0.02 + Math.random() * 0.03;
    }
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
        ctx.restore();
    }
}
// Pipes (Classic green pipes)
let pipes = [];
const PIPE_WIDTH = 88;
const PIPE_GAP = 170;
let pipeSpawnTimer = 0;
function spawnPipe() {
    const groundHeight = 80 * scaleRatio;
    const minHeight = 80 * scaleRatio;
    const maxHeight = canvas.height - groundHeight - PIPE_GAP * scaleRatio - minHeight;
    const topHeight = minHeight + Math.random() * (maxHeight - minHeight);
    
    pipes.push({
        x: canvas.width,
        topHeight: topHeight,
        bottomHeight: canvas.height - groundHeight - topHeight - PIPE_GAP * scaleRatio,
        width: PIPE_WIDTH * scaleRatio,
        passed: false
    });
}
function updatePipes() {
    pipeSpawnTimer++;
    const actualInterval = 140; // Spacing between pipes
    
    if (pipeSpawnTimer > actualInterval) {
        spawnPipe();
        pipeSpawnTimer = 0;
    }
    const pipeSpeed = 2.8 * scaleRatio;
    const groundHeight = 80 * scaleRatio;
    for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= pipeSpeed;
        // Collision Check
        if (
            bird.x + bird.radius > p.x &&
            bird.x - bird.radius < p.x + p.width
        ) {
            // Top pipe collision
            if (bird.y - bird.radius < p.topHeight) {
                triggerGameOver();
            }
            // Bottom pipe collision
            if (bird.y + bird.radius > canvas.height - groundHeight - p.bottomHeight) {
                triggerGameOver();
            }
        }
        // Score Check
        if (!p.passed && p.x + p.width / 2 < bird.x) {
            score++;
            p.passed = true;
            scoreVal.textContent = score;
            sound.playScore();
            // Score burst particles (retro confetti)
            for (let j = 0; j < 10; j++) {
                particles.push(new Particle(
                    bird.x + bird.radius,
                    bird.y,
                    j % 2 === 0 ? '#fcdc14' : '#ffffff',
                    (Math.random() - 0.2) * 4,
                    (Math.random() - 0.5) * 6,
                    3 + Math.random() * 3
                ));
            }
        }
        // Remove out-of-screen pipes
        if (p.x + p.width < 0) {
            pipes.splice(i, 1);
        }
    }
}
function drawPipes() {
    pipes.forEach(p => {
        const groundHeight = 80 * scaleRatio;
        // Top pipe
        drawSinglePipe(p.x, 0, p.width, p.topHeight, true);
        // Bottom pipe
        drawSinglePipe(p.x, canvas.height - groundHeight - p.bottomHeight, p.width, p.bottomHeight, false);
    });
}
function drawSinglePipe(x, y, w, h, isTop) {
    ctx.save();
    
    // Outer black cartoon border
    ctx.strokeStyle = '#543847';
    ctx.lineWidth = 4;
    // Pipe body fill (Classic green gradient)
    const bodyGrad = ctx.createLinearGradient(x, y, x + w, y);
    bodyGrad.addColorStop(0, '#5cb823');
    bodyGrad.addColorStop(0.18, '#73c732');
    bodyGrad.addColorStop(0.4, '#a3e048');
    bodyGrad.addColorStop(0.7, '#5cb823');
    bodyGrad.addColorStop(1, '#3c7a14');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.stroke();
    // Pipe highlight stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x + w * 0.15, y, w * 0.1, h);
    // Draw Cap/Lip
    const capHeight = 30 * scaleRatio;
    const capExtra = 5 * scaleRatio;
    const capY = isTop ? y + h - capHeight : y;
    const capGrad = ctx.createLinearGradient(x - capExtra, capY, x + w + capExtra, capY);
    capGrad.addColorStop(0, '#5cb823');
    capGrad.addColorStop(0.2, '#73c732');
    capGrad.addColorStop(0.5, '#a3e048');
    capGrad.addColorStop(0.8, '#5cb823');
    capGrad.addColorStop(1, '#3c7a14');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.rect(x - capExtra, capY, w + capExtra * 2, capHeight);
    ctx.fill();
    ctx.stroke();
    // Cap highlight stripe
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x - capExtra + (w + capExtra * 2) * 0.15, capY, (w + capExtra * 2) * 0.08, capHeight);
    ctx.restore();
}
// Parallax Background Assets (Clouds & City)
let clouds = [];
let buildings = [];
function initBackground() {
    clouds = [];
    buildings = [];
    // Pre-create big cartoon clouds drifting in the blue sky
    const numClouds = 5;
    for (let i = 0; i < numClouds; i++) {
        clouds.push({
            x: Math.random() * canvas.width * 1.5,
            y: 40 + Math.random() * (canvas.height * 0.35),
            scale: 0.6 + Math.random() * 0.6,
            speed: 0.18 + Math.random() * 0.15
        });
    }
    // Pre-create cartoon city silhouette
    const numBuildings = Math.ceil(canvas.width / 60) + 2;
    for (let i = 0; i < numBuildings; i++) {
        buildings.push({
            x: i * 70,
            width: 60 + Math.random() * 20,
            height: 60 + Math.random() * 80,
            color: '#b2e8ed' // pale silhouette blue
        });
    }
}
function updateAndDrawBackground() {
    // 1. Draw Clouds
    clouds.forEach(c => {
        if (gameState === STATE_PLAYING) {
            c.x -= c.speed * scaleRatio;
            if (c.x + 200 * c.scale < 0) {
                c.x = canvas.width + 100;
                c.y = 40 + Math.random() * (canvas.height * 0.35);
            }
        }
        drawCloud(c.x, c.y, c.scale);
    });
    // 2. Draw City Silhouette (Parallax Speed: 0.1)
    const groundHeight = 80 * scaleRatio;
    ctx.fillStyle = '#8bcad0'; // Light retro cyan silhouette
    buildings.forEach((b, index) => {
        if (gameState === STATE_PLAYING) {
            b.x -= 0.15 * scaleRatio;
            if (b.x + b.width < 0) {
                // Wrap to end
                const prevIndex = (index === 0) ? buildings.length - 1 : index - 1;
                b.x = buildings[prevIndex].x + 70;
            }
        }
        ctx.fillRect(b.x, canvas.height - groundHeight - b.height * scaleRatio, b.width * scaleRatio, b.height * scaleRatio);
    });
}
// Function to draw fluffy cartoon clouds
function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * scaleRatio, scale * scaleRatio);
    ctx.fillStyle = '#ffffff';
    
    ctx.beginPath();
    ctx.arc(50, 50, 30, 0, Math.PI * 2);
    ctx.arc(90, 40, 40, 0, Math.PI * 2);
    ctx.arc(140, 50, 30, 0, Math.PI * 2);
    ctx.arc(90, 60, 30, 0, Math.PI * 2);
    ctx.rect(50, 50, 90, 30);
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();
}
// Animated ground (Grass and Dirt)
let groundOffset = 0;
function drawGround() {
    const groundHeight = 80 * scaleRatio;
    const groundY = canvas.height - groundHeight;
    // 1. Dirt Fill
    ctx.fillStyle = '#ddd894';
    ctx.fillRect(0, groundY, canvas.width, groundHeight);
    // 2. Green Grass Layer
    ctx.fillStyle = '#5cb823';
    ctx.fillRect(0, groundY, canvas.width, 14 * scaleRatio);
    // 3. Grass Highlights (Diagonal stripes)
    if (gameState === STATE_PLAYING) {
        groundOffset -= 2.8 * scaleRatio;
        if (groundOffset <= -24 * scaleRatio) {
            groundOffset = 0;
        }
    }
    ctx.fillStyle = '#73c732';
    const stripeWidth = 10 * scaleRatio;
    const gap = 14 * scaleRatio;
    for (let x = groundOffset; x < canvas.width + stripeWidth * 2; x += stripeWidth + gap) {
        ctx.beginPath();
        ctx.moveTo(x, groundY);
        ctx.lineTo(x + stripeWidth, groundY);
        ctx.lineTo(x + stripeWidth - 6 * scaleRatio, groundY + 14 * scaleRatio);
        ctx.lineTo(x - 6 * scaleRatio, groundY + 14 * scaleRatio);
        ctx.closePath();
        ctx.fill();
    }
    // 4. Ground boundaries black line
    ctx.strokeStyle = '#543847';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(canvas.width, groundY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, groundY + 14 * scaleRatio);
    ctx.lineTo(canvas.width, groundY + 14 * scaleRatio);
    ctx.stroke();
}
// Game Over Action
function triggerGameOver() {
    if (gameState === STATE_GAMEOVER) return;
    
    gameState = STATE_GAMEOVER;
    sound.playCrash();
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('neon_flap_highscore', highScore.toString());
    }
    // Show Overlay UI
    finalScore.textContent = score;
    finalBest.textContent = highScore;
    gameOverScreen.classList.remove('hidden');
    hud.classList.add('hidden');
    // Crash confetti
    for (let i = 0; i < 30; i++) {
        particles.push(new Particle(
            bird.x,
            bird.y,
            i % 2 === 0 ? '#f75a38' : '#fcdc14',
            (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 10,
            4 + Math.random() * 5
        ));
    }
}
// Start Game Play
function startGame() {
    score = 0;
    scoreVal.textContent = '0';
    pipes = [];
    particles = [];
    pipeSpawnTimer = 0;
    
    bird.reset();
    
    startScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    
    gameState = STATE_PLAYING;
}
// Screen Resizing & Responsive Physics Scales
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    scaleX = canvas.width / REF_WIDTH;
    scaleY = canvas.height / REF_HEIGHT;
    scaleRatio = Math.min(scaleX, scaleY);
    if (scaleRatio < 0.5) scaleRatio = 0.5;
    bird.reset();
    initBackground();
}
window.addEventListener('resize', resizeCanvas);
// Controls (Keyboard & Tap)
window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        if (gameState === STATE_PLAYING) {
            bird.jump();
        } else if (gameState === STATE_START) {
            startGame();
        } else if (gameState === STATE_GAMEOVER) {
            startGame();
        }
    }
});
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameState === STATE_PLAYING) {
        bird.jump();
    }
});
canvas.addEventListener('mousedown', (e) => {
    if (gameState === STATE_PLAYING) {
        bird.jump();
    }
});
startBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
});
restartBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startGame();
});
// Primary Game Loop
function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Sky Background
    ctx.fillStyle = '#70c5cf';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Clouds and silhouette city parallax updates
    updateAndDrawBackground();
    if (gameState === STATE_PLAYING || gameState === STATE_GAMEOVER) {
        if (gameState === STATE_PLAYING) {
            updatePipes();
        }
        bird.update();
        // Particles
        for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].update();
            if (particles[i].alpha <= 0) {
                particles.splice(i, 1);
            }
        }
        // Draw Pipes
        drawPipes();
        // Draw Particles
        particles.forEach(p => p.draw());
        // Draw Bird
        bird.draw();
    } else {
        // Hovering beautiful bird on start screen
        bird.y = (canvas.height * 0.45) + Math.sin(Date.now() * 0.005) * 12 * scaleRatio;
        bird.wingAngle += 0.1;
        bird.draw();
    }
    // Draw Grass Ground Layer
    drawGround();
    requestAnimationFrame(gameLoop);
}
// Initialization
resizeCanvas();
bestVal.textContent = highScore;
requestAnimationFrame(gameLoop);
