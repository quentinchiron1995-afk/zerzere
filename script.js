// ---------------------------
// PAGES
// ---------------------------
const pages = {
    sound: document.getElementById('page-sound'),
    home: document.getElementById('page-home'),
    rules: document.getElementById('page-rules'),
    menu: document.getElementById('page-menu'),
    game: document.getElementById('page-game')
};

// ---------------------------
// ELEMENTS
// ---------------------------
const btnActivateSound = document.getElementById('btn-activate-sound');
const btnToggleSound = document.getElementById('btn-toggle-sound');
const btnPlay = document.getElementById('btn-play');
const btnRules = document.getElementById('btn-rules');
const btnEndGame = document.getElementById('btn-end-game');
const chronoEl = document.getElementById('chrono');
const diffs = document.querySelectorAll('.diff');
const btnBacks = document.querySelectorAll('.btn-back');

// ---------------------------
// AUDIO
// ---------------------------
const bgMusic = document.getElementById("music");
bgMusic.volume = 1;

// Coups audio (WebAudio pour compatibilité mobile)
let audioCtx = null;
let coupsBuffer = null;
let coupsSource = null;

// ---------------------------
// CHRONO
// ---------------------------
let musicMuted = false;
let timerInterval = null;
let timeLeft = 0;

// ---------------------------
// FONCTIONS
// ---------------------------

// Affiche la page demandée
function showPage(page){
    Object.values(pages).forEach(p => p.classList.remove('active'));
    page.classList.add('active');
    bgMusic.volume = (page === pages.home) ? 1 : 0.003;
}

// Mute / unmute
function toggleMute(){
    musicMuted = !musicMuted;
    bgMusic.muted = musicMuted;
    btnToggleSound.textContent = musicMuted ? "🔇" : "🔊";
}

// Préparer WebAudio pour coups.mp3
async function loadCoups(){
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (!coupsBuffer){
        try {
            const res = await fetch("coups.mp3");
            const arrayBuffer = await res.arrayBuffer();
            coupsBuffer = await audioCtx.decodeAudioData(arrayBuffer);
            console.log("Coups chargé !");
        } catch(e){
            console.error("Erreur coups :", e);
        }
    }
}

// Jouer coups en boucle à volume initial
function playCoups(volume = 0.1){
    if (!audioCtx || !coupsBuffer) return;

    if(coupsSource) coupsSource.stop();

    coupsSource = audioCtx.createBufferSource();
    coupsSource.buffer = coupsBuffer;
    coupsSource.loop = true;

    const gainNode = audioCtx.createGain();
    gainNode.gain.value = volume;

    coupsSource.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    coupsSource.start();

    return gainNode;
}

// Stop le son coups
function stopCoups(){
    if(coupsSource){
        coupsSource.stop();
        coupsSource = null;
    }
}

// Chrono
function startTimer(duration){
    clearInterval(timerInterval);
    timeLeft = duration;
    updateChrono();
    btnEndGame.style.display = 'none';

    // Jouer coups à volume faible
    const gainNode = playCoups(0.1);

    timerInterval = setInterval(() => {
        timeLeft--;
        updateChrono();

        if(timeLeft <= 0){
            clearInterval(timerInterval);
            chronoEl.textContent = '00:00';
            btnEndGame.style.display = 'block';

            // Monter le volume à 1 progressivement
            if(gainNode){
                gainNode.gain.linearRampToValueAtTime(1, audioCtx.currentTime + 0.5);
            }
        }
    },1000);
}

function updateChrono(){
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    chronoEl.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function clearTimer(){
    if(timerInterval){ clearInterval(timerInterval); timerInterval = null; }
    stopCoups();
}

// ---------------------------
// EVENTS
// ---------------------------

// Activer musique + preload coups
btnActivateSound.addEventListener('click', async () => {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state === 'suspended') await audioCtx.resume();

    try { await bgMusic.play(); } catch(e){ console.log("Erreur musique :", e); }
    await loadCoups();

    showPage(pages.home);
});

// Toggle son musique
btnToggleSound.addEventListener('click', toggleMute);

// Navigation pages
btnPlay.addEventListener('click', () => showPage(pages.menu));
btnRules.addEventListener('click', () => showPage(pages.rules));

btnBacks.forEach(b => b.addEventListener('click', () => {
    clearTimer();
    btnEndGame.style.display = 'none';
    showPage(pages.home);
}));

// Choix difficulté
diffs.forEach(d => {
    d.addEventListener('click', async () => {
        if(audioCtx.state === 'suspended') await audioCtx.resume();
        const sec = parseInt(d.dataset.sec);
        startTimer(sec);
        showPage(pages.game);
    });
});

// Bouton fin de jeu
btnEndGame.addEventListener('click', () => {
    clearTimer();
    showPage(pages.menu);
});
