const gamePoints = document.querySelectorAll('.game-point');
const overlay = document.getElementById('game-overlay');
const gameContainer = document.getElementById('game-container');
const closeGame = document.getElementById('close-game');
const finalReward = document.getElementById('final-reward');
const treasure = document.getElementById('treasure');
const backToHome = document.getElementById('back-to-home');

const gamesOrder = ['flappy', 'puzzle', 'snake'];
if(!localStorage.getItem('flappyUnlocked')) localStorage.setItem('flappyUnlocked', true);

updateStatus();

function showNotification(message, type='yellow', duration=3000){
    const notif = document.createElement('div');
    notif.textContent = message;
    notif.style.position = 'fixed';
    notif.style.top = '20px';
    notif.style.left = '50%';
    notif.style.transform = 'translateX(-50%)';
    notif.style.padding = '15px 25px';
    notif.style.borderRadius = '12px';
    notif.style.color = '#000';
    notif.style.fontWeight = '600';
    notif.style.fontFamily = 'sans-serif';
    notif.style.zIndex = '9999';
    notif.style.boxShadow = '0 5px 15px rgba(0,0,0,0.2)';
    notif.style.opacity = '0';
    notif.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    notif.style.background = type==='green' ? '#a8e6cf' : '#ffeaa7';
    document.body.appendChild(notif);
    requestAnimationFrame(() => {
        notif.style.opacity = '1';
        notif.style.transform = 'translateX(-50%) translateY(0)';
    });
    setTimeout(() => {
        notif.style.opacity = '0';
        notif.style.transform = 'translateX(-50%) translateY(-20px)';
        setTimeout(() => notif.remove(), 300);
    }, duration);
}

gamePoints.forEach(point => {
    if(point.classList.contains('treasure')) return;
    point.addEventListener('click', ()=> {
        const game = point.dataset.game;
        const unlocked = localStorage.getItem(game+'Unlocked');
        if(unlocked){
            document.body.classList.add('game-open'); // <-- aggiungi sfondo rosellino
            overlay.style.display='flex';
            if(game === 'snake') loadSnakeGame();
            else if(game === 'flappy') loadFlappyBird();
            else if(game === 'puzzle') loadFallingBallsGame();
        } else showNotification('Completa i giochi precedenti per sbloccare questo!', 'yellow');
    });
});





treasure.addEventListener('click', () => {
    if(gamesOrder.every(g => localStorage.getItem(g+'Complete'))){
        finalReward.style.display='block';
        window.scrollTo({ top:0, behavior:'smooth' });
    } else showNotification('Completa prima tutti i giochi per scoprire il tesoro!', 'yellow');
});


closeGame.addEventListener('click', ()=> {
    overlay.style.display='none';
    gameContainer.innerHTML='';
    document.body.classList.remove('game-open'); // <-- togli sfondo quando chiudi il gioco
});
function updateStatus(){
    gamesOrder.forEach((game,i)=> {
        const unlocked = localStorage.getItem(game+'Unlocked');
        const completed = localStorage.getItem(game+'Complete');
        const statusEl = document.getElementById('status-'+game);
        if(completed){
            statusEl.textContent='Completato ✅';
            if(i<gamesOrder.length-1) localStorage.setItem(gamesOrder[i+1]+'Unlocked', true);
        } else if(unlocked) statusEl.textContent='Sbloccato 🔓';
        else statusEl.textContent='Bloccato 🔒';
    });
    const treasureStatus = treasure.querySelector('.status');
    if(gamesOrder.every(g => localStorage.getItem(g+'Complete'))){
        treasureStatus.textContent = 'Cliccami 💎';
        treasure.classList.add('pulse');
    } else treasureStatus.textContent = 'Bloccato 🔒';
}

function completeGame(game){
    localStorage.setItem(game+'Complete', true);
    overlay.style.display='none';
    gameContainer.innerHTML='';
    document.body.classList.remove('game-open'); // <-- togli sfondo anche qui
    updateStatus();
}

backToHome.addEventListener('click', () => {
    finalReward.style.display = 'none';
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

const heartsContainer = document.createElement('div');
heartsContainer.id = 'hearts-bg';
document.body.appendChild(heartsContainer);

function createHearts(num = 5) { // più cuori per intervallo
    const container = document.getElementById('hearts-bg');
    for (let i = 0; i < num; i++) {
        const heart = document.createElement('div');
        heart.classList.add('heart');
        heart.textContent = '🔵';

        // posizione orizzontale casuale
        heart.style.left = Math.random() * 100 + 'vw';

        // dimensione casuale
        heart.style.fontSize = (5 + Math.random() * 15) + 'px';

        // velocità di caduta casuale (più veloce)
        heart.style.animationDuration = (3 + Math.random() * 3) + 's';

        // delay iniziale breve
        heart.style.animationDelay = Math.random() * 1 + 's';

        // margine verticale casuale per evitare accumuli
        heart.style.top = Math.random() * 20 + 'vh';

        container.appendChild(heart);

        heart.addEventListener('animationend', () => heart.remove());
    }
}

setInterval(() => createHearts(6), 300);

createHearts(20);

// Costanti per personalizzazione
const PARTICLE_COUNT = 150;
const MAX_PARTICLES = 250;
const COLORS = ['#6a11cb', '#2575fc', '#ff6b6b', '#ff9e6b', '#ffdf99', '#bde0fe', '#a8e6cf'];
const EXPLOSION_STRENGTH = 5;
const WIND_FACTOR = 0.15;
const GRAVITY = 0.04;

class Particle {
    constructor(x, y, vx, vy, size, color) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.size = size;
        this.color = color;
        this.alpha = 1;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.08;
        this.trailLength = Math.random() * 4 + 2;
        this.shape = Math.random() > 0.7 ? 'star' : 'circle';
    }

    update() {
        this.vx += (Math.random() - 0.5) * WIND_FACTOR;
        this.vy += GRAVITY;
        this.x += this.vx;
        this.y += this.vy;
        this.alpha *= 0.97;
        this.size *= 0.985;
        this.rotation += this.rotationSpeed;
        return this.alpha > 0.01 && this.size > 0.5;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.shadowBlur = this.size * 1.5;
        ctx.shadowColor = `${this.color}80`;

        if (this.shape === 'circle') {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(0, 0, this.size, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.fillStyle = this.color;
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                ctx.lineTo(0, -this.size);
                ctx.rotate(Math.PI / 5);
                ctx.lineTo(0, this.size);
                ctx.rotate(Math.PI / 5);
            }
            ctx.fill();
        }

        for (let i = 1; i < this.trailLength; i++) {
            const trailAlpha = this.alpha / i * 0.5;
            const trailSize = this.size / i;
            ctx.globalAlpha = trailAlpha;
            ctx.shadowBlur = trailSize;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(-this.vx * i * 0.5, -this.vy * i * 0.5, trailSize, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('intro-overlay');
    const canvas = document.getElementById('particle-canvas');
    const ctx = canvas.getContext('2d', { alpha: true });
    const letterEmoji = document.querySelector('.letter-emoji');
    if (!overlay || !canvas || !ctx || !letterEmoji) return;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    let particles = [];
    let animationId = null;

    function createParticles(count = PARTICLE_COUNT) {
        for (let i = 0; i < count && particles.length < MAX_PARTICLES; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = EXPLOSION_STRENGTH + Math.random() * 2;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed;
            const size = Math.random() * 6 + 3;
            const color = COLORS[Math.floor(Math.random() * COLORS.length)];
            particles.push(new Particle(centerX, centerY, vx, vy, size, color));
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let i = particles.length - 1; i >= 0; i--) {
            if (!particles[i].update()) particles.splice(i, 1);
            else particles[i].draw(ctx);
        }
        animationId = requestAnimationFrame(animate);
        if (particles.length === 0 && overlay.classList.contains('fading')) cancelAnimationFrame(animationId);
    }

    createParticles(15);
    animate();

    setTimeout(() => letterEmoji.classList.add('animate-in'), 500);

    setTimeout(() => {
        letterEmoji.classList.add('animate-out');
        createParticles(PARTICLE_COUNT);
    }, 1700);

    overlay.addEventListener('click', e => {
        e.preventDefault();
        letterEmoji.classList.add('animate-out');
        createParticles(PARTICLE_COUNT);
    }, { once: true });
});


