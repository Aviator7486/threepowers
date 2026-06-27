// =================================================================
// THREE POWERS - WWII Grand Strategy v1.8 (Safe Layout Edition)
// =================================================================
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const WIDTH = 960;
const HEIGHT = 620; // Expanded to give the header text absolute breathing room

canvas.width = WIDTH;
canvas.height = HEIGHT;

let currentTurn = "USA";
let playerFaction = "USA";
let gameIsOver = false;
let gameResultText = "";
let gameWinnerFaction = null;

// Thread lock gatekeeper to block clicks during AI execution
let isAiProcessing = false;

const factions = {
    USA:    { name: "USA",    color: "#0066ff" },
    UK:     { name: "UK",     color: "#ffcc00" }, // Gold
    MOSCOW: { name: "MOSCOW", color: "#cc0000" }  // Soviet Red
};

// Shifting the entire layout coordinates down to completely clear the headers
const airports = [
    { id: 0, name: "Airport A (West Zone)", x: 220, y: 380, owner: null, positions: [] },
    { id: 1, name: "Airport B (North Zone)", x: 480, y: 260, owner: null, positions: [] },
    { id: 2, name: "Airport C (East Zone)", x: 740, y: 380, owner: null, positions: [] },
    { id: 3, name: "Airport D (South Zone)", x: 480, y: 500, owner: null, positions: [] }
];

// Re-centered button to align flawlessly with the new diamond layout
const playAgainBtn = { x: 380, y: 355, w: 200, h: 50 };

// Generate 12, 3, 6, and 9 o'clock flag positions
airports.forEach(airport => {
    const offset = 55; 
    airport.positions = [
        { x: airport.x,          y: airport.y - offset, owner: null }, 
        { x: airport.x + offset, y: airport.y,          owner: null }, 
        { x: airport.x,          y: airport.y + offset, owner: null }, 
        { x: airport.x - offset, y: airport.y,          owner: null }  
    ];
});

function getFactionColor(factionName) {
    return factions[factionName] ? factions[factionName].color : "#555555";
}

function checkForClaim(airport) {
    if (airport.owner !== null) return false;

    const count = airport.positions.filter(pos => pos.owner === currentTurn).length;
    if (count === 4) {
        airport.owner = currentTurn;
        checkGameOver();
        return true;
    }
    return false;
}

function checkGameOver() {
    const tallies = { USA: 0, UK: 0, MOSCOW: 0 };
    airports.forEach(a => { if (a.owner) tallies[a.owner]++; });

    // Direct Victory: A single superpower locks down 2 full airports
    for (let f in tallies) {
        if (tallies[f] >= 2) {
            gameIsOver = true;
            gameWinnerFaction = f;
            gameResultText = `${f} Achieves Global Dominance`;
            return;
        }
    }

    // Strategic Truce: All 3 countries hold exactly 1 airport
    if (tallies.USA >= 1 && tallies.UK >= 1 && tallies.MOSCOW >= 1) {
        gameIsOver = true;
        gameWinnerFaction = null;
        gameResultText = "GLOBAL TRUCE DECLARED";
        return;
    }
}

function resetGame() {
    currentTurn = "USA";
    gameIsOver = false;
    isAiProcessing = false;
    gameResultText = "";
    gameWinnerFaction = null;

    airports.forEach(airport => {
        airport.owner = null;
        airport.positions.forEach(pos => {
            pos.owner = null;
        });
    });

    draw();
}

function aiMakeMove() {
    if (gameIsOver) return false;

    let validMoves = [];

    for (let airport of airports) {
        if (airport.owner !== null) continue; 

        for (let pos of airport.positions) {
            if (pos.owner !== currentTurn) {
                const myFlags = airport.positions.filter(p => p.owner === currentTurn).length;

                let maxOpponentFlags = 0;
                ["USA", "UK", "MOSCOW"].forEach(f => {
                    if (f !== currentTurn) {
                        const count = airport.positions.filter(p => p.owner === f).length;
                        if (count > maxOpponentFlags) maxOpponentFlags = count;
                    }
                });

                validMoves.push({
                    airport: airport,
                    pos: pos,
                    myFlags: myFlags,
                    maxOpponentFlags: maxOpponentFlags
                });
            }
        }
    }

    if (validMoves.length === 0) return false;

    let targetMove = null;
    let winningMoves = validMoves.filter(m => m.myFlags === 3);
    let blockingMoves = validMoves.filter(m => m.maxOpponentFlags === 3);

    if (winningMoves.length > 0) {
        targetMove = winningMoves[Math.floor(Math.random() * winningMoves.length)];
    } else if (blockingMoves.length > 0) {
        targetMove = blockingMoves[Math.floor(Math.random() * blockingMoves.length)];
    } else {
        targetMove = validMoves[Math.floor(Math.random() * validMoves.length)];
    }

    if (targetMove) {
        targetMove.pos.owner = currentTurn;
        checkForClaim(targetMove.airport);
        return true;
    }
    return false;
}

function nextTurn() {
    if (gameIsOver) {
        isAiProcessing = false;
        return;
    }

    if (currentTurn === "USA") currentTurn = "UK";
    else if (currentTurn === "UK") currentTurn = "MOSCOW";
    else currentTurn = "USA";

    if (currentTurn !== playerFaction) {
        isAiProcessing = true; // Block input clicks
        setTimeout(() => {
            if (gameIsOver) {
                isAiProcessing = false;
                return;
            }
            const moved = aiMakeMove();
            if (moved) {
                nextTurn();
            }
            draw();
        }, 600); 
    } else {
        isAiProcessing = false; // Enable clicks for player
        draw();
    }
}

function draw() {
    ctx.fillStyle = "#0a1f0a";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Main Headers
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px Arial";
    ctx.textAlign = "center";
    ctx.fillText("THREE POWERS", WIDTH / 2, 60);

    ctx.font = "18px Arial";
    ctx.fillStyle = "#88cc88";
    ctx.fillText(`Factions: USA (Blue)  |  UK (Gold)  |  Moscow (Red)`, WIDTH / 2, 105);

    if (!gameIsOver) {
        ctx.font = "bold 28px Arial";
        ctx.fillStyle = getFactionColor(currentTurn);
        ctx.fillText(`Current Turn: ${currentTurn}`, WIDTH / 2, 150);
    }

    // Render Tactical Map Grid
    airports.forEach(airport => {
        const isLocked = airport.owner !== null;
        const ringColor = isLocked ? getFactionColor(airport.owner) : "#555555";
                
        ctx.strokeStyle = ringColor;
        ctx.lineWidth = isLocked ? 12 : 6;
        ctx.beginPath();
        ctx.arc(airport.x, airport.y, 38, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isLocked ? getFactionColor(airport.owner) + "33" : "#112211";
        ctx.beginPath();
        ctx.arc(airport.x, airport.y, 24, 0, Math.PI * 2);
        ctx.fill();

        airport.positions.forEach(pos => {
            const dotColor = pos.owner ? getFactionColor(pos.owner) : "#334433";
            ctx.fillStyle = dotColor;
            
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, pos.owner ? 14 : 10, 0, Math.PI * 2);
            ctx.fill();

            if (pos.owner) {
                ctx.strokeStyle = "#000000";
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        });

        ctx.fillStyle = isLocked ? getFactionColor(airport.owner) : "#ffffff";
        ctx.font = "bold 14px Arial";
        ctx.fillText(airport.name, airport.x, airport.y + 85);
    });

    // Game Over Banner Display
    if (gameIsOver) {
        ctx.fillStyle = "rgba(10, 31, 10, 0.85)";
        ctx.fillRect(0, 110, WIDTH, 100);

        ctx.font = "bold 46px Arial"; 
        ctx.fillStyle = gameWinnerFaction ? getFactionColor(gameWinnerFaction) : "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(gameResultText, WIDTH / 2, 175);

        // Reset Interface Button
        ctx.fillStyle = "#113311";
        ctx.strokeStyle = "#88cc88";
        ctx.lineWidth = 3;
        ctx.fillRect(playAgainBtn.x, playAgainBtn.y, playAgainBtn.w, playAgainBtn.h);
        ctx.strokeRect(playAgainBtn.x, playAgainBtn.y, playAgainBtn.w, playAgainBtn.h);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 18px Arial";
        ctx.fillText("PLAY AGAIN", playAgainBtn.x + (playAgainBtn.w / 2), playAgainBtn.y + 32);
    }
}

canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    if (gameIsOver) {
        if (clickX >= playAgainBtn.x && clickX <= playAgainBtn.x + playAgainBtn.w &&
            clickY >= playAgainBtn.y && clickY <= playAgainBtn.y + playAgainBtn.h) {
            resetGame();
        }
        return;
    }

    if (currentTurn !== playerFaction || isAiProcessing) return;

    let madeMove = false;

    for (let airport of airports) {
        if (airport.owner !== null) continue; 

        for (let idx = 0; idx < airport.positions.length; idx++) {
            let pos = airport.positions[idx];
            const dist = Math.hypot(clickX - pos.x, clickY - pos.y);
            if (dist < 22) { 
                if (pos.owner === currentTurn) return; 

                pos.owner = currentTurn; 
                madeMove = true;
                                    
                checkForClaim(airport);
                draw(); 
                nextTurn();
                break;
            }
        }
        if (madeMove) break;
    }
});

draw();