function loadSnakeGame() {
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


    gameContainer.innerHTML = `
        <div id="snake-score" style="
            color:#0f0; 
            text-align:center; 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            font-size:20px; 
            margin-bottom:10px;
            user-select:none;
            text-shadow: 0 0 5px #0f0;
        ">
            Punteggio: 0 / 30
        </div>
        <canvas id="snake-canvas" width="${canvasSize}" height="${canvasSize}" 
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
        <div id="snake-controls" style="
            display:flex; 
            justify-content:center; 
            margin-top:15px;
            gap: 15px;
            user-select:none;
        ">
            <button data-dir="UP" aria-label="Su" style="font-size:24px; padding:10px 15px; border-radius:8px; border:none; background:#0f0; color:#111; cursor:pointer; box-shadow: 0 0 10px #0f0;">↑</button>
        </div>
        <div id="snake-controls-mid" style="
            display:flex; 
            justify-content:center; 
            margin-top:8px;
            gap: 15px;
            user-select:none;
        ">
            <button data-dir="LEFT" aria-label="Sinistra" style="font-size:24px; padding:10px 15px; border-radius:8px; border:none; background:#0f0; color:#111; cursor:pointer; box-shadow: 0 0 10px #0f0;">←</button>
            <button data-dir="DOWN" aria-label="Giù" style="font-size:24px; padding:10px 15px; border-radius:8px; border:none; background:#0f0; color:#111; cursor:pointer; box-shadow: 0 0 10px #0f0;">↓</button>
            <button data-dir="RIGHT" aria-label="Destra" style="font-size:24px; padding:10px 15px; border-radius:8px; border:none; background:#0f0; color:#111; cursor:pointer; box-shadow: 0 0 10px #0f0;">→</button>
        </div>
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

    const canvas = document.getElementById('snake-canvas');
    const ctx = canvas.getContext('2d');

    const targetScore = 3; //30
    let snake = [];
    let direction = 'RIGHT';
    let nextDirection = 'RIGHT';
    let food = {};
    let score = 0;
    let speed = 120; // ms per frame, più veloce per più fluidità
    let snakeColor = '#0f0';
    let animationFrameId = null;
    let lastFrameTime = 0;
    let isGameOver = false;
    let notificationShown = false;



    // Per animazione cuore
    const heartsContainer = document.createElement('div');
    heartsContainer.style.position = 'fixed';
    heartsContainer.style.top = '0';
    heartsContainer.style.left = '0';
    heartsContainer.style.width = '100%';
    heartsContainer.style.height = '100%';
    heartsContainer.style.pointerEvents = 'none';
    document.body.appendChild(heartsContainer);

    // Setup eventi
    document.addEventListener('keydown', handleKey);
    document.querySelectorAll('#snake-controls button, #snake-controls-mid button').forEach(btn => {
        btn.addEventListener('click', () => changeDirectionTouch(btn.dataset.dir));
    });
    document.getElementById('restart-btn').addEventListener('click', resetGame);


    startCountdown();


    function resetGame() {
        isGameOver = false;
        notificationShown = false; // <--- qui
        snake = [];
        direction = 'RIGHT';
        nextDirection = 'RIGHT';
        score = 0;
        snakeColor = getRandomColor();
        updateScore();
        generateFood();
        cancelAnimationFrame(animationFrameId);
        startCountdown();
    }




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
        snake = [{ x: 8 * box, y: 8 * box }];
        direction = 'RIGHT';
        nextDirection = 'RIGHT';
        score = 0;
        snakeColor = getRandomColor();
        updateScore();
        generateFood();
    }

    function gameLoop(timestamp) {
        if (timestamp - lastFrameTime > speed) {
            update();
            draw();
            lastFrameTime = timestamp;
        }
        animationFrameId = requestAnimationFrame(gameLoop);
    }

    function update() {
        direction = nextDirection;

        let headX = snake[0].x;
        let headY = snake[0].y;

        switch (direction) {
            case 'LEFT': headX -= box; break;
            case 'RIGHT': headX += box; break;
            case 'UP': headY -= box; break;
            case 'DOWN': headY += box; break;
        }

        if (
            headX < 0 || headX >= canvas.width ||
            headY < 0 || headY >= canvas.height ||
            snake.some(seg => seg.x === headX && seg.y === headY)
        ) {
            if (score < targetScore) { // <-- aggiunto controllo
                if (!notificationShown) {
                    showNotification(`Game Over! Punteggio: ${score}. Schiaccia ricomincia!`, 'yellow');
                    notificationShown = true;
                }
                isGameOver = true;
                cancelAnimationFrame(animationFrameId);
                return;
            }
        }



        // Mangia cibo
        if (headX === food.x && headY === food.y) {
            snake.unshift({ x: headX, y: headY });
            score++;
            snakeColor = getRandomColor();
            updateScore();
            animateHeart(food.x + box / 2, food.y + box / 2);
            generateFood();

            if (score >= targetScore) {
                showNotification("Hai completato il gioco! 🎉", 'lime');
                cancelAnimationFrame(animationFrameId);
                completeGame('snake');
                return;
            }
        } else {
            snake.pop();
            snake.unshift({ x: headX, y: headY });
        }
    }

function draw() {
    // Sfondo con pattern a scacchiera scura
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Gradiente per il corpo dello snake
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#0f0');
    gradient.addColorStop(1, '#00ff00');

    ctx.shadowColor = '#0f0';
    ctx.shadowBlur = 10;

    snake.forEach((seg, i) => {
        // testa più luminosa
        ctx.fillStyle = i === 0 ? '#0fff0f' : gradient;
        ctx.fillRect(seg.x + 1, seg.y + 1, box - 2, box - 2);
    });

    ctx.shadowBlur = 0;

    // Disegna occhi sulla testa
    if (snake.length > 0) {
        const head = snake[0];
        const eyeRadius = box / 8;
        const pupilRadius = eyeRadius / 2;

        // Posizioni occhi relative alla testa
        let eyeOffsetX1, eyeOffsetY1, eyeOffsetX2, eyeOffsetY2;

        switch (direction) {
            case 'RIGHT':
                eyeOffsetX1 = box * 0.65;
                eyeOffsetY1 = box * 0.25;
                eyeOffsetX2 = box * 0.65;
                eyeOffsetY2 = box * 0.75;
                break;
            case 'LEFT':
                eyeOffsetX1 = box * 0.35;
                eyeOffsetY1 = box * 0.25;
                eyeOffsetX2 = box * 0.35;
                eyeOffsetY2 = box * 0.75;
                break;
            case 'UP':
                eyeOffsetX1 = box * 0.25;
                eyeOffsetY1 = box * 0.35;
                eyeOffsetX2 = box * 0.75;
                eyeOffsetY2 = box * 0.35;
                break;
            case 'DOWN':
                eyeOffsetX1 = box * 0.25;
                eyeOffsetY1 = box * 0.65;
                eyeOffsetX2 = box * 0.75;
                eyeOffsetY2 = box * 0.65;
                break;
            default:
                // default occhi centrati
                eyeOffsetX1 = box * 0.3;
                eyeOffsetY1 = box * 0.3;
                eyeOffsetX2 = box * 0.7;
                eyeOffsetY2 = box * 0.7;
        }

        // Disegna occhi bianchi
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(head.x + eyeOffsetX1, head.y + eyeOffsetY1, eyeRadius, 0, Math.PI * 2);
        ctx.arc(head.x + eyeOffsetX2, head.y + eyeOffsetY2, eyeRadius, 0, Math.PI * 2);
        ctx.fill();

        // Disegna pupille nere
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(head.x + eyeOffsetX1, head.y + eyeOffsetY1, pupilRadius, 0, Math.PI * 2);
        ctx.arc(head.x + eyeOffsetX2, head.y + eyeOffsetY2, pupilRadius, 0, Math.PI * 2);
        ctx.fill();
    }

    // Disegna cibo come cerchio con bagliore
    ctx.fillStyle = '#ff4444';
    ctx.shadowColor = '#ff4444';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(food.x + box / 2, food.y + box / 2, box / 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
}

    

    function handleKey(e) {
        if (isGameOver) return;
        if (e.repeat) return; // evita input ripetuti troppo veloci
        switch (e.key) {
            case 'ArrowLeft':
            case 'a':
            case 'A':
                if (direction !== 'RIGHT') nextDirection = 'LEFT';
                break;
            case 'ArrowRight':
            case 'd':
            case 'D':
                if (direction !== 'LEFT') nextDirection = 'RIGHT';
                break;
            case 'ArrowUp':
            case 'w':
            case 'W':
                if (direction !== 'DOWN') nextDirection = 'UP';
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                if (direction !== 'UP') nextDirection = 'DOWN';
                break;
            case ' ':
                startCountdown();
                break;
        }
    }

    function changeDirectionTouch(dir) {
        if (dir === 'LEFT' && direction !== 'RIGHT') nextDirection = 'LEFT';
        if (dir === 'RIGHT' && direction !== 'LEFT') nextDirection = 'RIGHT';
        if (dir === 'UP' && direction !== 'DOWN') nextDirection = 'UP';
        if (dir === 'DOWN' && direction !== 'UP') nextDirection = 'DOWN';
    }

    function generateFood() {
        let valid = false;
        while (!valid) {
            food = {
                x: Math.floor(Math.random() * gridCount) * box,
                y: Math.floor(Math.random() * gridCount) * box
            };
            valid = !snake.some(seg => seg.x === food.x && seg.y === food.y);
        }
    }

    function updateScore() {
        const scoreEl = document.getElementById('snake-score');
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
        }, 3000);
    }

}
