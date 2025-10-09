function loadFlappyBird() {
    const gameContainer = document.getElementById('game-container');
    const isMobile = window.innerWidth <= 300;

    // Dimensioni canvas responsive
    const maxCanvasWidth = isMobile ?
        Math.min(window.innerWidth - 20, window.innerHeight - 150) :
        Math.min(window.innerWidth - 40, 300);
    const canvasWidth = maxCanvasWidth;
    const canvasHeight = Math.floor(canvasWidth * 1.5); 

    gameContainer.innerHTML = `
        <div id="flappy-score" style="
            color:#0f0; 
            text-align:center; 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            font-size:${isMobile ? '16px' : '20px'}; 
            margin-bottom:10px;
            user-select:none;
            text-shadow: 0 0 5px #0f0;
        ">
            Punteggio: 0 / 40
        </div>
        <canvas id="flappy-canvas" width="${canvasWidth}" height="${canvasHeight}" 
            style="
                background: linear-gradient(to bottom, #87ceeb, #ccefff);
                display:block; 
                margin: 0 auto; 
                border-radius: ${isMobile ? '10px' : '15px'}; 
                border: 3px solid #0f0;
                box-shadow: 0 0 20px #0f0aa8;
                touch-action: none;
                max-width: 100%;
            "></canvas>
        <div style="text-align:center; margin-top:55px; font-size:${isMobile ? '14px' : '18px'}; color:#0f0; user-select:none;">
            ${isMobile ? 'Tocca lo schermo per saltare' : 'Clicca per saltare'}
        </div>
        <div style="text-align:center; margin-top:15px;">
            <button id="restart-btn" style="
                font-size:${isMobile ? '16px' : '18px'}; 
                padding:${isMobile ? '6px 16px' : '8px 20px'}; 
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

    const canvas = document.getElementById('flappy-canvas');
    const ctx = canvas.getContext('2d');

    const gravity = 0.3;
    const jumpStrength = -6;
    const pipeWidth = 50;
    const pipeGap = isMobile ? 150 : 170;
    const pipeSpeed = 3;
    const birdRadius = isMobile ? 8 : 10; // prima 12/15
    const targetScore = 3; // 30

    let bird = { x: canvasWidth / 4, y: canvasHeight / 2, velocity: 0 };
    let pipes = [];
    let frameCount = 0;
    let score = 0;
    let animationFrameId = null;
    let gameOver = false;

    // Container per animazioni cuore (usato per effetto salto)
    const heartsContainer = document.createElement('div');
    heartsContainer.style.position = 'fixed';
    heartsContainer.style.top = '0';
    heartsContainer.style.left = '0';
    heartsContainer.style.width = '100%';
    heartsContainer.style.height = '100%';
    heartsContainer.style.pointerEvents = 'none';
    heartsContainer.style.zIndex = '9998';
    document.body.appendChild(heartsContainer);

    // Eventi
    setupEvents();

    startCountdown();

    function setupEvents() {
        document.addEventListener('keydown', e => {
            if (e.code === 'Space' || e.key === ' ') {
                e.preventDefault();
                if (!gameOver) jump();
                else startCountdown();
            }
        });
        canvas.addEventListener('click', () => {
            if (!gameOver) jump();
            else startCountdown();
        });
        canvas.addEventListener('touchstart', e => {
            e.preventDefault();
            if (!gameOver) jump();
            else startCountdown();
        }, { passive: false });
        document.getElementById('restart-btn').addEventListener('click', startCountdown);
    }

    function startCountdown() {
        cancelAnimationFrame(animationFrameId);
        gameOver = false;
        score = 0;
        updateScore();
        pipes = [];
        bird = { x: canvasWidth / 4, y: canvasHeight / 2, velocity: 0 };
        frameCount = 0;

        let countdown = 3;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        function drawCountdown() {
            ctx.fillStyle = '#87ceeb';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = '#0ff';
            ctx.font = `bold ${canvasWidth / 4}px 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.shadowColor = '#0ff';
            ctx.shadowBlur = 20;
            ctx.fillText(countdown > 0 ? countdown : 'GO!', canvas.width / 2, canvas.height / 2);

            if (countdown > 0) {
                countdown--;
                setTimeout(drawCountdown, 1000);
            } else {
                animationFrameId = requestAnimationFrame(gameLoop);
            }
        }
        drawCountdown();
    }

    function jump() {
        bird.velocity = jumpStrength;
        animateHeart(bird.x, bird.y);
    }

    function gameLoop() {
        update();
        draw();
        if (!gameOver) {
            animationFrameId = requestAnimationFrame(gameLoop);
        }
    }

    function update() {
        frameCount++;

        // Aggiorna velocità e posizione uccellino
        bird.velocity += gravity;
        bird.y += bird.velocity;

        // Genera nuovi tubi ogni 90 frame circa
        if (frameCount % 90 === 0) {
            const minPipeHeight = 50;
            const maxPipeHeight = canvasHeight - pipeGap - minPipeHeight;
            const topPipeHeight = Math.floor(Math.random() * (maxPipeHeight - minPipeHeight + 1)) + minPipeHeight;
            pipes.push({
                x: canvasWidth,
                topHeight: topPipeHeight,
                bottomY: topPipeHeight + pipeGap,
                bottomHeight: canvasHeight - (topPipeHeight + pipeGap)
            });
        }

        // Muovi tubi a sinistra e rimuovi quelli fuori schermo
        pipes.forEach(pipe => pipe.x -= pipeSpeed);
        if (pipes.length && pipes[0].x + pipeWidth < 0) pipes.shift();

        // Controlla collisioni con tubi
        for (const pipe of pipes) {
            if (
                bird.x + birdRadius > pipe.x && bird.x - birdRadius < pipe.x + pipeWidth &&
                (bird.y - birdRadius < pipe.topHeight || bird.y + birdRadius > pipe.bottomY)
            ) {
                endGame();
                return;
            }
        }

        // Collisione con il suolo o cielo
        if (bird.y + birdRadius > canvasHeight || bird.y - birdRadius < 0) {
            endGame();
            return;
        }

        pipes.forEach(pipe => {
            if (!pipe.passed && pipe.x + pipeWidth < bird.x - birdRadius) {
                pipe.passed = true;
                score++;
                updateScore();

                if(score >= targetScore) {
                    showNotification("Hai completato il gioco! 🎉", 'lime');
                    gameOver = true;
                    cancelAnimationFrame(animationFrameId);
                    completeGame('flappy');
                }
            }
        });
    }

    function draw() {
        // Sfondo cielo sfumato
        const skyGradient = ctx.createLinearGradient(0, 0, 0, canvasHeight);
        skyGradient.addColorStop(0, '#87ceeb');
        skyGradient.addColorStop(1, '#ccefff');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // Disegna tubi
        ctx.fillStyle = '#228B22';
        ctx.shadowColor = '#006400';
        ctx.shadowBlur = 10;
        pipes.forEach(pipe => {
            // tubo superiore
            ctx.fillRect(pipe.x, 0, pipeWidth, pipe.topHeight);
            // tubo inferiore
            ctx.fillRect(pipe.x, pipe.bottomY, pipeWidth, pipe.bottomHeight);
        });
        ctx.shadowBlur = 0;

        // Disegna uccellino (cerchio giallo con ombra)
        ctx.fillStyle = '#FFD700';
        ctx.shadowColor = '#FFA500';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.ellipse(bird.x, bird.y, birdRadius * 1.2, birdRadius, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Occhio uccellino
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(bird.x + birdRadius / 3, bird.y - birdRadius / 3, birdRadius / 4, 0, Math.PI * 2);
        ctx.fill();
    }

    function endGame() {
        gameOver = true;
        showNotification(`Game Over! Punteggio: ${score}`, 'yellow');
        cancelAnimationFrame(animationFrameId);
    }

    function updateScore() {
        const scoreEl = document.getElementById('flappy-score');
        scoreEl.textContent = `Punteggio: ${score}`;
    }

    function animateHeart(x, y) {
        const heart = document.createElement('div');
        heart.textContent = '❤️';
        heart.style.position = 'fixed';
        heart.style.left = (canvas.getBoundingClientRect().left + x - birdRadius) + 'px';
        heart.style.top = (canvas.getBoundingClientRect().top + y - birdRadius) + 'px';
        heart.style.fontSize = `${birdRadius * 2}px`;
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

    function showNotification(message, color = 'lime') {
        let notif = document.createElement('div');
        notif.textContent = message;
        notif.style.position = 'fixed';
        notif.style.top = '20px';
        notif.style.left = '50%';
        notif.style.transform = 'translateX(-50%)';
        notif.style.background = color;
        notif.style.color = '#111';
        notif.style.padding = isMobile ? '10px 20px' : '12px 25px';
        notif.style.borderRadius = '20px';
        notif.style.fontWeight = 'bold';
        notif.style.fontSize = isMobile ? '14px' : '16px';
        notif.style.fontFamily = "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif";
        notif.style.boxShadow = `0 0 15px ${color}`;
        notif.style.zIndex = '9999';
        notif.style.userSelect = 'none';
        notif.style.opacity = '0';
        notif.style.transition = 'opacity 0.5s ease';

        document.body.appendChild(notif);

        requestAnimationFrame(() => {
            notif.style.opacity = '1';
        });

        setTimeout(() => {
            notif.style.opacity = '0';
            setTimeout(() => notif.remove(), 500);
        }, 2500);
    }
}
