// Elementos DOM
const startBtn = document.getElementById('start-btn');
const startScreen = document.getElementById('start-screen');
const gameContainer = document.getElementById('game-container');
const world = document.getElementById('world');
const playerEl = document.getElementById('player');
const decorationsContainer = document.getElementById('decorations');
const obstaclesContainer = document.getElementById('obstacles-container');
const particlesContainer = document.getElementById('particles-container');
const strawberriesContainer = document.getElementById('strawberries-container');

// Interfaz
const counterText = document.getElementById('counter-text');
const notificationBanner = document.getElementById('notification-banner');
const notificationText = document.getElementById('notification-text');

// Personajes UI
const chars = {
    bear: document.getElementById('bear'),
    chiguiro: document.getElementById('chiguiro'),
    copeton: document.getElementById('copeton'),
    whale: document.getElementById('whale')
};
const charBtns = {
    bear: document.getElementById('btn-sel-bear'),
    chiguiro: document.getElementById('btn-sel-chiguiro'),
    copeton: document.getElementById('btn-sel-copeton'),
    whale: document.getElementById('btn-sel-whale')
};

// Controles Móviles
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnJump = document.getElementById('btn-jump');

// Estado del juego
let gameActive = false;
let animationFrameId;

// Físicas del jugador
const player = {
    y: 0,
    vy: 0,
    worldX: 0,
    speed: 7,
    jumpForce: 16,
    gravity: 0.8,
    isGrounded: true,
    facingLeft: false,
    activeChar: 'bear'
};

// Controles
const keys = { left: false, right: false, jump: false };

// Progreso y Coleccionables
let strawberryCount = 0;
let strawberriesList = [];
let obstaclesList = [];
let unlocked = { bear: true, chiguiro: false, copeton: false, whale: false };

// Nivel
let maxWorldWidth = 35000; // Se actualizará dinámicamente

// --- GENERACIÓN DEL MUNDO ---
function generateDecorations() {
    for(let i = 0; i < 80; i++) {
        const decor = document.createElement('div');
        decor.className = 'decor';
        const xPos = Math.random() * maxWorldWidth; 
        decor.style.left = `${xPos}px`;
        const scale = 0.5 + Math.random() * 0.8;
        decor.style.transform = `scale(${scale})`;
        
        if (xPos < 8800) {
            decor.classList.add('frailejon');
            decor.innerHTML = `<div class="fr-stem" style="height:${40 + Math.random() * 40}px"></div>
                               <div class="fr-leaves" style="width:${30 + Math.random() * 20}px; height:${30 + Math.random() * 20}px; bottom:${40}px; left:-7px;"></div>`;
        } else if (xPos < 17600) {
            decor.classList.add('palma-moriche');
            decor.innerHTML = `<div class="mo-trunk" style="height:${80 + Math.random() * 60}px"></div>
                               <div class="mo-leaves" style="bottom:${70}px;"></div>`;
        } else if (xPos < 26400) {
            decor.classList.add('palma-cera');
            decor.innerHTML = `<div class="ce-trunk" style="height:${150 + Math.random() * 100}px"></div>
                               <div class="ce-leaves" style="bottom:${140}px;"></div>`;
        } else {
            decor.classList.add('manglar');
            decor.innerHTML = `<div class="ma-roots"></div>
                               <div class="ma-leaves"></div>`;
        }
        decorationsContainer.appendChild(decor);
    }
}

// Fauna de fondo aleatoria
setInterval(() => {
    if(!gameActive) return;
    const fauna = document.createElement('div');
    fauna.className = 'decor fauna-fly';
    
    if (strawberryCount < 22) fauna.classList.add('condor');
    else if (strawberryCount < 44) fauna.classList.add('corocora');
    else if (strawberryCount < 66) fauna.classList.add('corocora'); 
    else fauna.classList.add('gaviota');

    fauna.style.top = `${10 + Math.random() * 30}%`;
    document.querySelector('.sky').appendChild(fauna);

    setTimeout(() => { fauna.remove(); }, 10000);
}, 5000);

function generateStrawberriesAndObstacles() {
    let currentX = 800; // Posición X inicial

    // Generaremos 48 grupos (12 por zona). Cada grupo tiene 2 fresas (12 * 2 = 24 fresas por zona). Total: 96 fresas.
    // Como solo necesitas 88 para ganar, ¡tienes un margen de error por si se te pasa alguna!
    for(let i = 0; i < 48; i++) { 
        
        let obsType = '';
        let baseW = 60;
        let baseH = 60;
        let yOffset = 0;

        // Cambiamos de zona cada 12 clusters (24 fresas)
        if (i < 12) {
            obsType = 'obs-frailejon';
            baseW = 60; baseH = 60;
        } else if (i < 24) {
            obsType = 'obs-tronco';
            baseW = 80; baseH = 40;
        } else if (i < 36) {
            obsType = 'obs-nube';
            baseW = 120; baseH = 60;
            yOffset = 60; // Las nubes empiezan bajas para que no te quedes atascado
        } else {
            obsType = 'obs-red';
            baseW = 80; baseH = 100;
        }

        // Crear una secuencia de saltos (2 o 3 plataformas por grupo)
        const platformCount = 2 + Math.floor(Math.random() * 2); 
        
        for (let j = 0; j < platformCount; j++) {
            const obs = document.createElement('div');
            obs.className = `obstacle ${obsType}`;
            obs.style.left = `${currentX}px`;
            obs.style.width = `${baseW}px`;
            
            let currentH = baseH;
            let currentY = yOffset;

            // Hacer que los obstáculos formen una "escalera"
            if (obsType === 'obs-frailejon' || obsType === 'obs-red') {
                currentH = baseH + (j * 40); // Crecen en altura desde el suelo
            } else if (obsType === 'obs-nube') {
                currentY = yOffset + (j * 70); // Flotan y van subiendo gradualmente
            } else if (obsType === 'obs-tronco') {
                currentH = baseH + (j * 20);
            }

            obs.style.height = `${currentH}px`;
            obs.style.bottom = `calc(25% + ${currentY}px)`;

            obstaclesContainer.appendChild(obs);
            obstaclesList.push({ el: obs, x: currentX, y: currentY, w: baseW, h: currentH });
            
            // Fresa coronando el esfuerzo: solo en la ÚLTIMA plataforma del grupo
            if (j === platformCount - 1) {
                const fresa = document.createElement('div');
                fresa.className = 'fresa';
                const fresaX = currentX + (baseW / 2) - 10; 
                
                let fresaY = currentY + currentH + 20; 
                if (obsType === 'obs-nube') fresaY = currentY + 300; // FLOTA SUPER ALTO para obligar a volar al Copetón
                
                fresa.style.left = `${fresaX}px`;
                fresa.style.bottom = `calc(25% + ${fresaY}px)`; 
                fresa.innerHTML = `<div class="sb-top"></div><div class="sb-body"></div>`;
                strawberriesContainer.appendChild(fresa);
                strawberriesList.push({ el: fresa, x: fresaX, y: fresaY, collected: false });
            }

            // Distancia (hueco) para el siguiente salto
            currentX += baseW + 120 + Math.random() * 50; 
        }

        currentX += 80; // Espacio después de bajar del último obstáculo
        
        // Añadir una fresa a nivel de suelo para animar el camino (o flotando si vuela/nada)
        const fresaSuelo = document.createElement('div');
        fresaSuelo.className = 'fresa';
        let fresaSueloY = 20; 
        if (obsType === 'obs-nube') fresaSueloY = 300 + Math.random() * 200; // Fresas flotantes libres altísimas
        if (obsType === 'obs-red') fresaSueloY = 100 + Math.random() * 100; // Fresas submarinas libres
        
        fresaSuelo.style.left = `${currentX}px`;
        fresaSuelo.style.bottom = `calc(25% + ${fresaSueloY}px)`; 
        fresaSuelo.innerHTML = `<div class="sb-top"></div><div class="sb-body"></div>`;
        strawberriesContainer.appendChild(fresaSuelo);
        strawberriesList.push({ el: fresaSuelo, x: currentX, y: fresaSueloY, collected: false });

        currentX += 300 + Math.random() * 150; // Gran espacio vacío hasta el próximo desafío
    }
    
    // Actualizar el límite del mundo para que el jugador nunca choque con una "pared invisible" prematura
    maxWorldWidth = currentX + 1500;
}

function generateWords() {
    const romanticWords = [
        "Maravillosa", "increible", "apoteosica", "divina", "tonsentida mia", 
        "ojitos peciosos", "Inteligente", "fuerte", "valiente", "resieliente", 
        "capaz", "unica", "incomparable", "amor incondicional", "mujer mia", 
        "pajarita peciosa", "montañita divina", "pincesita de mi vida", "amor de mi vida"
    ];

    // Esparcir las palabras a lo largo de todo el mapa generado
    const wordSpacing = (maxWorldWidth - 2000) / romanticWords.length; 
    
    romanticWords.forEach((word, index) => {
        const textEl = document.createElement('div');
        textEl.className = 'romantic-word';
        textEl.innerHTML = word;

        const xPos = 1500 + (index * wordSpacing);
        const yPos = 300 + Math.random() * 200; // Flotando alto en el cielo
        
        textEl.style.left = `${xPos}px`;
        textEl.style.bottom = `calc(25% + ${yPos}px)`;
        
        decorationsContainer.appendChild(textEl);
    });
}

// --- CONTROLES Y EVENTOS ---
window.addEventListener('keydown', (e) => {
    if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if(e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if(player.isGrounded || player.activeChar === 'copeton' || player.activeChar === 'whale') {
            jump();
        }
    }
});
window.addEventListener('keyup', (e) => {
    if(e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if(e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
});

const addTouch = (el, keyName) => {
    el.addEventListener('touchstart', (e) => { 
        e.preventDefault(); 
        keys[keyName] = true; 
        if(keyName === 'jump' && (player.isGrounded || player.activeChar === 'copeton' || player.activeChar === 'whale')) {
            jump();
        }
    });
    el.addEventListener('touchend', (e) => { e.preventDefault(); keys[keyName] = false; });
};
addTouch(btnLeft, 'left');
addTouch(btnRight, 'right');
addTouch(btnJump, 'jump');

// Cambiar personaje
window.selectCharacter = function(charId) {
    if(!unlocked[charId]) return;
    
    Object.values(chars).forEach(c => c.classList.remove('active'));
    Object.values(charBtns).forEach(b => b.classList.remove('active'));
    
    chars[charId].classList.add('active');
    charBtns[charId].classList.add('active');
    player.activeChar = charId;
    
    createParticles(window.innerWidth * 0.2, window.innerHeight * 0.7 - Math.abs(player.y), 15, '#fff', true);

    if(charId === 'copeton') {
        player.gravity = 0.3; // Vuelo
        player.jumpForce = 8; 
    } else if (charId === 'whale') {
        player.gravity = 0.1; // Flotación
        player.jumpForce = 5; 
    } else {
        player.gravity = 0.8;
        player.jumpForce = 16;
    }
};

function jump() {
    player.vy = -player.jumpForce;
    player.isGrounded = false;
}

// --- BUCLE PRINCIPAL DEL JUEGO ---
function gameLoop() {
    if(!gameActive) return;

    let isWalking = false;
    let hitWall = false;
    
    const playerScreenX = window.innerWidth * 0.2; 
    const playerWidth = 30; // Hitbox width for walls

    // Calcular colisiones con obstáculos ANTES de mover X
    let futureX = player.worldX;
    if(keys.left) futureX -= player.speed;
    if(keys.right) futureX += player.speed;

    let currentGroundY = 0; // Suelo por defecto

    obstaclesList.forEach(obs => {
        const obsScreenX = obs.x - futureX;
        
        // Si el jugador está sobre/dentro del rango horizontal del obstáculo
        if (obsScreenX < playerScreenX + playerWidth && obsScreenX + obs.w > playerScreenX - playerWidth) {
            const playerAbsoluteY = Math.abs(player.y);
            const obsTop = obs.y + obs.h;
            const obsBottom = obs.y;

            // Platforming: Si estamos cayendo o estamos sobre el obstáculo
            if (player.vy >= 0 && playerAbsoluteY >= obsTop - 20) {
                // El jugador aterriza o camina sobre el obstáculo
                currentGroundY = -obsTop;
            } else if (playerAbsoluteY < obsTop && playerAbsoluteY + 60 > obsBottom) {
                // Si no estamos por encima, sino que chocamos de lado
                hitWall = true;
            }
        }
    });

    if (!hitWall) {
        if(keys.left && player.worldX > 0) {
            player.worldX -= player.speed;
            player.facingLeft = true;
            isWalking = true;
        }
        if(keys.right && player.worldX < maxWorldWidth) {
            player.worldX += player.speed;
            player.facingLeft = false;
            isWalking = true;
        }
    }

    // Físicas Verticales
    player.vy += player.gravity;
    player.y += player.vy;

    // Límite de techo
    if (player.y < -window.innerHeight * 0.7) {
        player.y = -window.innerHeight * 0.7;
        player.vy = 0;
    }

    // Suelo o Plataforma
    if(player.y >= currentGroundY) {
        player.y = currentGroundY;
        player.vy = 0;
        player.isGrounded = true;
    } else {
        player.isGrounded = false;
    }

    // --- ACTUALIZACIÓN VISUAL ---
    world.style.transform = `translateX(${-player.worldX}px)`;
    playerEl.style.transform = `translateY(${player.y}px)`;

    const activeDOM = chars[player.activeChar];
    
    if(isWalking && (player.isGrounded || player.activeChar === 'whale' || player.activeChar === 'copeton')) activeDOM.classList.add('walking');
    else activeDOM.classList.remove('walking');

    if(player.facingLeft) activeDOM.classList.add('facing-left');
    else activeDOM.classList.remove('facing-left');

    if(!player.isGrounded && player.activeChar !== 'whale') playerEl.classList.add('jumping');
    else playerEl.classList.remove('jumping');

    // --- DETECCIÓN DE COLISIONES FRESAS ---
    const playerAbsoluteY = Math.abs(player.y); 

    strawberriesList.forEach(s => {
        if(!s.collected) {
            const sScreenX = s.x - player.worldX;
            if(Math.abs(sScreenX - playerScreenX) < 50) {
                if(Math.abs(s.y - playerAbsoluteY) < 60) {
                    collectStrawberry(s);
                }
            }
        }
    });

    animationFrameId = requestAnimationFrame(gameLoop);
}

// --- RECOLECCIÓN Y DESBLOQUEOS AUTOMÁTICOS ---
function collectStrawberry(s) {
    s.collected = true;
    s.el.classList.add('collected');
    
    strawberryCount++;
    counterText.textContent = strawberryCount;
    
    createParticles(window.innerWidth * 0.2, window.innerHeight * 0.7 - Math.abs(player.y), 5, '#e63946', true);
    
    checkUnlocks();
}

function checkUnlocks() {
    if(strawberryCount === 22 && !unlocked.chiguiro) {
        unlocked.chiguiro = true;
        charBtns.chiguiro.classList.remove('hidden');
        document.body.className = 'ecosystem-2'; 
        showNotification("✨ ¡Evolución a Chigüiro! <br><span class='eco-text'>Sube a los troncos para avanzar</span>");
        selectCharacter('chiguiro');
        player.vy = -20; 
    }
    
    if(strawberryCount === 44 && !unlocked.copeton) {
        unlocked.copeton = true;
        charBtns.copeton.classList.remove('hidden');
        document.body.className = 'ecosystem-3'; 
        showNotification("✨ ¡Evolución a Copetón! <br><span class='eco-text'>Presiona Saltar repetidamente para VOLAR</span>");
        selectCharacter('copeton');
        player.vy = -20; 
    }
    
    if(strawberryCount === 66 && !unlocked.whale) {
        unlocked.whale = true;
        charBtns.whale.classList.remove('hidden');
        document.body.className = 'ecosystem-4'; 
        showNotification("🐋 ¡Evolución a Ballena Jorobada! <br><span class='eco-text'>Nada libremente en las profundidades</span>");
        selectCharacter('whale');
        player.vy = -30; 
        
        setTimeout(() => {
            createParticles(window.innerWidth * 0.2, window.innerHeight * 0.7, 40, '#81d4fa', true);
        }, 800);
    }
    
    // Fin del Juego (22 fresas con cada animal = 88)
    if(strawberryCount >= 88 && gameActive) {
        gameActive = false; // Detener el bucle del juego
        
        // Mostrar pantalla final
        setTimeout(() => {
            document.getElementById('end-screen').classList.add('active');
            createParticles(window.innerWidth / 2, window.innerHeight / 2, 100, '#ffd166', true);
            createParticles(window.innerWidth / 2, window.innerHeight / 2, 100, '#ff4d6d', true);
        }, 500);
    }
}

function showNotification(msg) {
    notificationText.innerHTML = msg;
    notificationBanner.classList.remove('hidden');
    setTimeout(() => { notificationBanner.classList.add('hidden'); }, 5000);
}

// Sistema de partículas
function createParticles(x, y, count, color, isFixed = false) {
    for (let i = 0; i < count; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        const size = Math.random() * 6 + 2;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.backgroundColor = color;
        particle.style.boxShadow = `0 0 10px ${color}`;
        
        if (isFixed) {
            particle.style.left = `${x}px`;
            particle.style.top = `${y}px`;
            particlesContainer.appendChild(particle);
        } else {
            particle.style.left = `${x + (Math.random() - 0.5) * 50}px`;
            particle.style.top = `${y + (Math.random() - 0.5) * 50}px`;
            world.appendChild(particle);
        }

        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 50 + 20;
        const dx = Math.cos(angle) * velocity;
        const dy = Math.sin(angle) * velocity - 50;

        particle.animate([
            { transform: 'translate(0, 0)', opacity: 1 },
            { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 }
        ], {
            duration: Math.random() * 1000 + 1000,
            easing: 'ease-out'
        }).onfinish = () => particle.remove();
    }
}

// Inicialización
startBtn.addEventListener('click', () => {
    startScreen.classList.remove('active');
    gameContainer.classList.add('active');
    
    // Generar primero obstáculos para saber el tamaño real del mundo
    generateStrawberriesAndObstacles();
    generateDecorations();
    generateWords();
    
    gameActive = true;
    gameLoop();
});
