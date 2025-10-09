function loadFallingBallsGame() {
    const gridCount = 20; 
    const MIN_BOX_SIZE = 10;
    const isMobile = window.innerWidth <= 300;
    
    const tentativeMaxSize = isMobile ? 
        Math.min(window.innerWidth - 20, window.innerHeight - 150) : 
        Math.min(window.innerWidth - 40, 300);

    const minCanvasSize = MIN_BOX_SIZE * gridCount;
    const maxCanvasSize = Math.max(tentativeMaxSize, minCanvasSize);

    const box = Math.floor(maxCanvasSize / gridCount);
    const canvasSize = box * gridCount;

    const gameContainer = document.getElementById('game-container');
    gameContainer.innerHTML = `
        <div id="falling-score" style="
            color:#0f0; 
            text-align:center; 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            font-size:20px; 
            margin-bottom:10px;
            user-select:none;
            text-shadow: 0 0 5px #0f0;
        ">
            Punteggio: 0 / 40
        </div>
        <canvas id="falling-canvas" width="${canvasSize}" height="${canvasSize}" 
            style="
                background: linear-gradient(135deg, #111 25%, #222 25%, #222 50%, #111 50%, #111 75%, #222 75%, #222 100%);
                background-size: ${box * 2}px ${box * 2}px;
                display:block; 
                margin: 0 auto; 
                border-radius: 15px; 
                border: 3px solid #0f0;
                box-shadow: 0 0 20px #0f0aa8;
                touch-action: none;
            "></canvas>
        <div style="text-align:center; margin-top:15px;">
            <button id="restart-btn" style="
                font-size:18px; 
                padding:8px 20px; 
                border-radius:12px; 
                border:none; 
                background:#0f0; 
                color:#111; 
                cursor:pointer; 
                box-shadow: 0 0 15px #0f0;
                user-select:none;
            ">Ricomincia</button>
        </div>
    `;

    const canvas = document.getElementById('falling-canvas');
    const ctx = canvas.getContext('2d');

    const targetScore = 3; // 30
    let balls = [];
    let score = 0;
    let animationFrameId = null;
    let lastFrameTime = 0;
    const speed = 16; // ~60fps
    const maxBalls = 10;

    canvas.addEventListener('click', handleClick);
canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const touch = e.touches[0];
    handleClick({ clientX: touch.clientX, clientY: touch.clientY });
}, { passive: false });

    // Container per animazione cuore
    const heartsContainer = document.createElement('div');
    heartsContainer.style.position = 'fixed';
    heartsContainer.style.top = '0';
    heartsContainer.style.left = '0';
    heartsContainer.style.width = '100%';
    heartsContainer.style.height = '100%';
    heartsContainer.style.pointerEvents = 'none';
    document.body.appendChild(heartsContainer);

    // Eventi
    canvas.addEventListener('click', handleClick);
    document.getElementById('restart-btn').addEventListener('click', resetGame);

    startCountdown();

    function resetGame() {
        balls = [];
        score = 0;
        updateScore();
        isGameOver = false;
        notificationShown = false;
        cancelAnimationFrame(animationFrameId);
        startCountdown();
    }

    let isGameOver = false;
    let notificationShown = false;

    function startCountdown() {
        cancelAnimationFrame(animationFrameId);
        let countdown = 3;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        function drawCountdown() {
            ctx.fillStyle = '#111';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            if (countdown > 0) {
                ctx.fillStyle = '#0ff';
                ctx.font = `bold ${canvasSize / 4}px 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.shadowColor = '#0ff';
                ctx.shadowBlur = 20;
                ctx.fillText(countdown, canvas.width / 2, canvas.height / 2);
                countdown--;
                setTimeout(drawCountdown, 1000);
            } else {
                initGame();
                lastFrameTime = performance.now();
                animationFrameId = requestAnimationFrame(gameLoop);
            }
        }
        drawCountdown();
    }

    function initGame() {
        balls = [];
        score = 0;
        updateScore();
        isGameOver = false;
        notificationShown = false;
    }

    function gameLoop(timestamp) {
        if (isGameOver) return;
        if (timestamp - lastFrameTime > speed) {
            update();
            draw();
            lastFrameTime = timestamp;
        }
        animationFrameId = requestAnimationFrame(gameLoop);
    }

    function update() {
        // Aggiungi nuove palline casualmente fino a maxBalls
        if (balls.length < maxBalls && Math.random() < 0.02) {
            balls.push(createBall());
        }

        // Aggiorna posizione palline
        for (let i = balls.length - 1; i >= 0; i--) {
            const ball = balls[i];
            ball.y += ball.speed;

            // Se la pallina è caduta oltre il canvas, rimuovila e decrementa punteggio
            if (ball.y - ball.radius > canvas.height) {
                balls.splice(i, 1);
                score--;
                updateScore();
                animateHeart(ball.x, canvas.height - ball.radius);
                checkGameOver();
            }
        }
    }

    function draw() {
        // Sfondo con pattern a scacchiera scura
        ctx.fillStyle = '#111';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Disegna palline
        balls.forEach(ball => {
            const gradient = ctx.createRadialGradient(ball.x, ball.y, ball.radius * 0.3, ball.x, ball.y, ball.radius);
            gradient.addColorStop(0, ball.color);
            gradient.addColorStop(1, '#00000000');
            ctx.fillStyle = gradient;
            ctx.shadowColor = ball.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        });
    }

    function createBall() {
        const radius = box * 0.9 + Math.random() * box * 1.2; // raggio da 0.8 a 2 volte box
        return {
            x: Math.random() * (canvas.width - 2 * radius) + radius,
            y: -radius,
            radius: radius,
            speed: 1.5 + Math.random() * 2.3, // velocità variabile
            color: getRandomColor()
        };
    }

    function handleClick(e) {
        if (isGameOver) return;
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        // Controlla se il click è dentro una pallina
        for (let i = balls.length - 1; i >= 0; i--) {
            const ball = balls[i];
            const dx = clickX - ball.x;
            const dy = clickY - ball.y;
            if (dx * dx + dy * dy <= ball.radius * ball.radius) {
                // Pallina schiacciata
                balls.splice(i, 1);
                score++;
                updateScore();
                animateHeart(ball.x, ball.y);
                checkGameOver();
                break;
            }
        }
    }

    function updateScore() {
        const scoreEl = document.getElementById('falling-score');
        scoreEl.textContent = `Punteggio: ${score} / ${targetScore}`;
    }

    function animateHeart(x, y) {
        const heart = document.createElement('div');
        heart.textContent = '❤️';
        heart.style.position = 'fixed';
        heart.style.left = (canvas.getBoundingClientRect().left + x - box / 2) + 'px';
        heart.style.top = (canvas.getBoundingClientRect().top + y - box / 2) + 'px';
        heart.style.fontSize = `${box}px`;
        heart.style.opacity = '1';
        heart.style.pointerEvents = 'none';
        heart.style.transition = 'transform 0.8s ease-out, opacity 0.8s ease-out';
        heartsContainer.appendChild(heart);

        requestAnimationFrame(() => {
            heart.style.transform = 'translateY(-30px)';
            heart.style.opacity = '0';
        });

        setTimeout(() => heart.remove(), 800);
    }

    function getRandomColor() {
        const colors = ['#32CD32', '#00FA9A', '#7FFF00', '#ADFF2F', '#00FF7F', '#3CB371', '#2E8B57'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    function checkGameOver() {
        if (score >= targetScore) {
            showNotification("Hai vinto! 🎉", 'green');
            isGameOver = true;
            cancelAnimationFrame(animationFrameId);
            completeGame('puzzle');
        } else if (score < 0) {
            showNotification("Game Over, riprova!", 'yellow');
            isGameOver = true;
            cancelAnimationFrame(animationFrameId);
        }
    }

    // Notifica elegante in alto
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
}
