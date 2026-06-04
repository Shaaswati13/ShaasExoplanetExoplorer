/* Exoplanet Explorer Challenge - Core Game & UI Engine */

// State Management
let gameState = {
  currentScreen: "landing",
  visitedPlanets: new Set(),
  unlockedHints: new Set(), // tracks which learning hints the user clicked
  quizScore: 0,
  currentQuestionIndex: 0,
  quizHintsUsed: 0, // tracks count of quiz hints requested
  activePlanetIndex: 0,
  audioInitialized: false,
  musicPlaying: false,
  selectedPlanets: [], // 7 planets chosen randomly from the database
  quizQuestions: []    // 10 dynamically generated questions for the current session
};

// --- AUDIO SYNTHESIS ENGINE & YOUTUBE STREAMING PLAYER ---
// Hans Zimmer "Interstellar" Theme Audio Engine
let audioCtx = null;
let ambientGain = null;
let delayNode = null;
let musicInterval = null;
let currentMeasure = 0;

// Check if running locally via file:// protocol
const isLocalFile = window.location.protocol === 'file:';

// YouTube Player variables
let ytPlayer = null;
let ytPlayerReady = false;

// Local Audio variables
let localAudio = null;
let localAudioReady = false;

function initLocalAudio() {
  localAudio = new Audio();
  localAudio.src = "assets/ambient_music.mp3";
  localAudio.loop = true;
  
  localAudio.addEventListener('canplaythrough', () => {
    localAudioReady = true;
    console.log("Local audio file loaded and ready: " + localAudio.src);
  }, { once: true });
  
  localAudio.addEventListener('error', () => {
    // If MP3 fails, try loading MP4 (browsers play audio from MP4 containers natively)
    if (localAudio.src.endsWith(".mp3")) {
      console.log("Local MP3 not found. Trying local MP4 instead...");
      localAudio.src = "assets/ambient_music.mp4";
      localAudio.load();
    } else {
      localAudioReady = false;
      console.log("Local audio file not detected or failed to load. Falling back.");
    }
  });
}

// Load YouTube API asynchronously (ONLY if not running under file://)
(function loadYouTubeApi() {
  if (isLocalFile) {
    console.log("Local file:// protocol detected. Bypassing YouTube API to avoid CORS blocks. Synthesizer fallback active.");
    return;
  }
  const tag = document.createElement('script');
  tag.src = "https://www.youtube.com/iframe_api";
  const firstScriptTag = document.getElementsByTagName('script')[0];
  firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
})();

// API Ready callback
window.onYouTubeIframeAPIReady = function() {
  if (isLocalFile) return;
  ytPlayer = new YT.Player('yt-player', {
    height: '0',
    width: '0',
    videoId: 'UDVtMYqUAyw',
    playerVars: {
      'autoplay': 0,
      'controls': 0,
      'disablekb': 1,
      'loop': 1,
      'playlist': 'UDVtMYqUAyw', // required for looping
      'rel': 0,
      'showinfo': 0
    },
    events: {
      'onReady': (event) => {
        ytPlayerReady = true;
        ytPlayer.setVolume(50); // set to a comfortable level
        console.log("YouTube Interstellar Player loaded and ready.");
      },
      'onError': (error) => {
        console.warn("YouTube player failed to load. Synthesizer fallback active.", error);
      }
    }
  });
};

function initAudio() {
  if (gameState.audioInitialized) return;
  
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    
    // Create master gain for music soundtrack (synthesizer fallback)
    ambientGain = audioCtx.createGain();
    ambientGain.gain.setValueAtTime(0.001, audioCtx.currentTime); // start silent
    
    // Create stereo space delay
    delayNode = audioCtx.createDelay(1.0);
    delayNode.delayTime.setValueAtTime(0.4, audioCtx.currentTime);
    const delayFeedback = audioCtx.createGain();
    delayFeedback.gain.setValueAtTime(0.45, audioCtx.currentTime);
    
    // Route delay feedback loop
    delayNode.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    
    // -- ADDITIONAL SPACE AMBIENT: COSMIC SOLAR WIND NOISE --
    const bufferSize = audioCtx.sampleRate * 2;
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const noiseOutput = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      noiseOutput[i] = Math.random() * 2 - 1;
    }
    
    const noiseSource = audioCtx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;
    
    const noiseFilter = audioCtx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.Q.setValueAtTime(1.5, audioCtx.currentTime);
    noiseFilter.frequency.setValueAtTime(450, audioCtx.currentTime); // Center at 450Hz
    
    const windLfo = audioCtx.createOscillator();
    windLfo.frequency.setValueAtTime(0.04, audioCtx.currentTime); // 25s cycle
    const windLfoGain = audioCtx.createGain();
    windLfoGain.gain.setValueAtTime(220, audioCtx.currentTime);
    
    const windGain = audioCtx.createGain();
    windGain.gain.setValueAtTime(0.025, audioCtx.currentTime); // Soft, non-intrusive solar wind
    
    windLfo.connect(windLfoGain);
    windLfoGain.connect(noiseFilter.frequency);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(windGain);
    
    // Route wind into master gain and delay lines
    windGain.connect(ambientGain);
    windGain.connect(delayNode);
    
    // Start noise & LFO
    noiseSource.start(0);
    windLfo.start(0);
    
    // Connect to destination
    ambientGain.connect(audioCtx.destination);
    
    gameState.audioInitialized = true;
  } catch (e) {
    console.error("Failed to initialize Web Audio API", e);
  }
}

// Hans Zimmer Interstellar Theme Motif Synthesizer Sequencer (Fallback)
function playInterstellarTick() {
  if (!audioCtx || !gameState.musicPlaying) return;
  
  const now = audioCtx.currentTime;
  
  // Chord progression (Bass frequencies): A min -> F maj -> C maj -> G maj
  const bassNotes = [
    [55.00, 110.00], // A1, A2
    [43.65, 87.31],  // F1, F2
    [65.41, 130.81], // C2, C3
    [49.00, 98.00]   // G1, G2
  ];
  
  // Melodic motif (E5 - A5 / E5 - B5 / E5 - C6 / E5 - B5)
  const melodyNotes = [
    [659.25, 880.00],  // E5, A5
    [659.25, 987.77],  // E5, B5
    [659.25, 1046.50], // E5, C6
    [659.25, 987.77]   // E5, B5
  ];
  
  const bass = bassNotes[currentMeasure];
  const melody = melodyNotes[currentMeasure];
  
  // 1. Play deep organ bass note (sustains for 1.95s)
  bass.forEach(freq => {
    playOrganNode(freq, now, 1.95, 0.045);
  });
  
  // 2. Play first melody note (E5 at beat 1)
  playOrganNode(melody[0], now, 0.95, 0.065);
  
  // 3. Play second melody note (A5/B5/C6 at beat 3, 1.0s later)
  playOrganNode(melody[1], now + 1.0, 0.95, 0.065);
  
  // Advance timeline measure
  currentMeasure = (currentMeasure + 1) % 4;
}

// Helper to synthesize a swelling rich organ voice using oscillators detuned by harmonics
function playOrganNode(freq, startTime, duration, volume) {
  if (!audioCtx) return;
  
  const osc1 = audioCtx.createOscillator(); // Fundamental
  const osc2 = audioCtx.createOscillator(); // Sub-octave
  const osc3 = audioCtx.createOscillator(); // Octave
  const filter = audioCtx.createBiquadFilter();
  const gainNode = audioCtx.createGain();
  
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(freq, startTime);
  
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq / 2, startTime);
  
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(freq * 2, startTime);
  
  // Low-pass filter to make it sound warm and rich
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1000, startTime);
  
  // Symmetrical slow-attack / slow-release gain envelope (mimics organ blower)
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.15); // SWELL
  gainNode.gain.setValueAtTime(volume, startTime + duration - 0.15);
  gainNode.gain.linearRampToValueAtTime(0.001, startTime + duration); // DECAY
  
  osc1.connect(filter);
  osc2.connect(filter);
  osc3.connect(filter);
  filter.connect(gainNode);
  
  // Split signals to Master volume and Reverb delay line
  gainNode.connect(ambientGain);
  gainNode.connect(delayNode);
  
  osc1.start(startTime);
  osc2.start(startTime);
  osc3.start(startTime);
  
  osc1.stop(startTime + duration + 0.1);
  osc2.stop(startTime + duration + 0.1);
  osc3.stop(startTime + duration + 0.1);
}

// Start playing music (Local MP3 preferred; YouTube stream secondary; Synthesizer loop as offline fallback)
function startAmbientMusic() {
  gameState.musicPlaying = true;
  updateMusicButtonUI();
  
  // 1. Try to play local MP3 if loaded and available
  if (localAudioReady && localAudio) {
    try {
      localAudio.play();
      // Stop other streams/synths
      if (ytPlayerReady && ytPlayer) ytPlayer.pauseVideo();
      if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
      }
      return;
    } catch (e) {
      console.warn("Local MP3 play failed. Falling back.", e);
    }
  }
  
  // 2. Try to play high-fidelity YouTube stream if ready (and NOT local file:// protocol)
  if (!isLocalFile && ytPlayerReady && ytPlayer) {
    try {
      ytPlayer.playVideo();
      // Ensure local synth is cleared if running
      if (musicInterval) {
        clearInterval(musicInterval);
        musicInterval = null;
      }
      return;
    } catch (e) {
      console.warn("YouTube play failed. Falling back to local Web Audio Synthesizer.", e);
    }
  }
  
  // 3. Offline Fallback: Synthesizer loop
  if (!audioCtx) initAudio();
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  if (ambientGain) {
    ambientGain.gain.cancelScheduledValues(audioCtx.currentTime);
    ambientGain.gain.setValueAtTime(ambientGain.gain.value, audioCtx.currentTime);
    ambientGain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 1.5); // fade gain in
    
    if (!musicInterval) {
      currentMeasure = 0;
      playInterstellarTick(); // play immediately
      musicInterval = setInterval(playInterstellarTick, 2000);
    }
  }
}

// Stop playing music (Stops local MP3, YouTube player, and Synthesizer loop)
function stopAmbientMusic() {
  gameState.musicPlaying = false;
  updateMusicButtonUI();
  
  // 1. Pause Local MP3
  if (localAudio) {
    localAudio.pause();
  }
  
  // 2. Pause YouTube Player
  if (ytPlayerReady && ytPlayer) {
    try {
      ytPlayer.pauseVideo();
    } catch (e) {
      console.warn("YouTube pause failed.", e);
    }
  }
  
  // 3. Fade out local synthesizer loop
  if (ambientGain) {
    ambientGain.gain.cancelScheduledValues(audioCtx.currentTime);
    ambientGain.gain.setValueAtTime(ambientGain.gain.value, audioCtx.currentTime);
    ambientGain.gain.linearRampToValueAtTime(0.001, audioCtx.currentTime + 1.2); // fade gain out
    
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
  }
}

function toggleMusic() {
  if (gameState.musicPlaying) {
    stopAmbientMusic();
  } else {
    startAmbientMusic();
  }
}

function updateMusicButtonUI() {
  const musicBtn = document.getElementById("toggle-music-btn");
  if (musicBtn) {
    if (gameState.musicPlaying) {
      musicBtn.innerHTML = "<span>🔊</span> MUSIC";
      musicBtn.classList.add("active");
    } else {
      musicBtn.innerHTML = "<span>🔇</span> MUSIC";
      musicBtn.classList.remove("active");
    }
  }
}

// SFX: Short high-tech hover tick
function playHoverSFX() {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = "sine";
  osc.frequency.setValueAtTime(800, audioCtx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.05);
  
  gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
  
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc.start(0);
  osc.stop(audioCtx.currentTime + 0.06);
}

// SFX: Answer correct chime
function playCorrectSFX() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  
  // High-pitched double chime
  const frequencies = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (Arpeggio)
  frequencies.forEach((freq, index) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + index * 0.08);
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + index * 0.08 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.08 + 0.45);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start(now + index * 0.08);
    osc.stop(now + index * 0.08 + 0.5);
  });
}

// SFX: Answer wrong buzzer
function playWrongSFX() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  
  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();
  
  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(130, now);
  osc1.frequency.linearRampToValueAtTime(85, now + 0.35);
  
  osc2.type = "sawtooth";
  osc2.frequency.setValueAtTime(133, now); // slightly detuned for thickness
  osc2.frequency.linearRampToValueAtTime(87, now + 0.35);
  
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(350, now);
  
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  
  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  
  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + 0.4);
  osc2.stop(now + 0.4);
}

// SFX: Mission complete fanfare
function playCompleteSFX() {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;
  
  const synthChords = [196.00, 261.63, 329.63, 392.00, 523.25, 659.25, 783.99]; // G3, C4, E4, G4, C5, E5, G5
  synthChords.forEach((freq, index) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const delay = audioCtx.createDelay();
    
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now + index * 0.05);
    
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + index * 0.05 + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.05 + 1.8);
    
    delay.delayTime.setValueAtTime(0.12, now);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start(now + index * 0.05);
    osc.stop(now + index * 0.05 + 2.0);
  });
}


// --- UNIVERSE CANVAS BACKGROUND ENGINE ---
let canvas = null;
let ctx = null;
let stars = [];
let particles = [];
let galaxies = [];
let shootingStars = [];
let activeVictoryConfetti = false;
let confettiParticles = [];

class TwinklingStar {
  constructor(w, h) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.size = Math.random() * 1.5;
    this.maxAlpha = Math.random() * 0.8 + 0.2;
    this.alpha = Math.random() * this.maxAlpha;
    this.speed = Math.random() * 0.05 + 0.01;
    this.direction = Math.random() > 0.5 ? 1 : -1;
    // Slow drifting velocity
    this.vx = (Math.random() - 0.5) * 0.08;
    this.vy = (Math.random() - 0.5) * 0.08;
  }
  
  update(w, h) {
    this.alpha += this.speed * this.direction;
    if (this.alpha >= this.maxAlpha) {
      this.alpha = this.maxAlpha;
      this.direction = -1;
    } else if (this.alpha <= 0.05) {
      this.alpha = 0.05;
      this.direction = 1;
    }
    
    // Drifting coordinates
    this.x += this.vx;
    this.y += this.vy;
    if (this.x < 0) this.x = w;
    if (this.x > w) this.x = 0;
    if (this.y < 0) this.y = h;
    if (this.y > h) this.y = 0;
  }
  
  draw(context) {
    context.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;
    context.beginPath();
    context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    context.fill();
  }
}

class SpaceParticle {
  constructor(w, h) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.size = Math.random() * 2 + 1;
    this.color = Math.random() > 0.5 ? "rgba(0, 229, 255, 0.25)" : "rgba(139, 92, 246, 0.25)";
    this.speedY = Math.random() * 0.15 + 0.05; // slowly drifting downwards
    this.speedX = (Math.random() - 0.5) * 0.06;
  }
  
  update(w, h) {
    this.x += this.speedX;
    this.y += this.speedY;
    if (this.y > h) {
      this.y = 0;
      this.x = Math.random() * w;
    }
  }
  
  draw(context) {
    context.fillStyle = this.color;
    context.shadowBlur = 10;
    context.shadowColor = this.color;
    context.beginPath();
    context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0; // reset
  }
}

class DistantGalaxy {
  constructor(w, h) {
    this.x = Math.random() * w;
    this.y = Math.random() * h;
    this.radius = Math.random() * 80 + 40;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() * 0.0003 + 0.0001);
    this.color = Math.random() > 0.5 ? "rgba(139, 92, 246, 0.08)" : "rgba(26, 79, 255, 0.08)";
  }
  
  update() {
    this.rotation += this.rotationSpeed;
  }
  
  draw(context) {
    context.save();
    context.translate(this.x, this.y);
    context.rotate(this.rotation);
    
    // Draw gaseous spiral arms
    const grad = context.createRadialGradient(0, 0, 5, 0, 0, this.radius);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.15)");
    grad.addColorStop(0.3, this.color);
    grad.addColorStop(0.7, "rgba(0, 229, 255, 0.02)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    
    context.fillStyle = grad;
    context.beginPath();
    context.ellipse(0, 0, this.radius, this.radius * 0.45, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

class ShootingStar {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.reset();
  }
  
  reset() {
    this.x = Math.random() * this.w * 0.8;
    this.y = Math.random() * this.h * 0.5;
    this.len = Math.random() * 80 + 45;
    this.speed = Math.random() * 8 + 6;
    this.angle = Math.PI / 6 + (Math.random() - 0.5) * 0.1; // roughly 30 degrees down
    this.opacity = 1.0;
    this.fadeSpeed = Math.random() * 0.015 + 0.015;
    this.delay = Math.random() * 600; // wait state before firing
  }
  
  update() {
    if (this.delay > 0) {
      this.delay--;
      return;
    }
    
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;
    this.opacity -= this.fadeSpeed;
    
    if (this.opacity <= 0) {
      this.reset();
    }
  }
  
  draw(context) {
    if (this.delay > 0 || this.opacity <= 0) return;
    
    context.strokeStyle = `rgba(0, 229, 255, ${this.opacity})`;
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(this.x, this.y);
    context.lineTo(
      this.x - Math.cos(this.angle) * this.len,
      this.y - Math.sin(this.angle) * this.len
    );
    context.stroke();
  }
}

class ConfettiParticle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * 4 + 1.5;
    this.color = `hsla(${Math.random() * 50 + 180}, 100%, 70%, ${Math.random() * 0.7 + 0.3})`; // Cyan/blue palette
    this.vx = (Math.random() - 0.5) * 8;
    this.vy = (Math.random() - 0.5) * 8 - 4; // initial upward burst
    this.gravity = 0.12;
    this.alpha = 1.0;
    this.decay = Math.random() * 0.015 + 0.01;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += this.gravity;
    this.alpha -= this.decay;
  }
  
  draw(context) {
    context.save();
    context.globalAlpha = this.alpha;
    context.fillStyle = this.color;
    context.shadowBlur = 8;
    context.shadowColor = this.color;
    context.beginPath();
    context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

function initCanvasBackground() {
  canvas = document.getElementById("space-canvas");
  if (!canvas) return;
  
  ctx = canvas.getContext("2d");
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  
  // Layer 1: Twinkling starfield (approx 160 stars)
  stars = [];
  for (let i = 0; i < 160; i++) {
    stars.push(new TwinklingStar(canvas.width, canvas.height));
  }
  
  // Layer 3: Drifting particles (depth layer)
  particles = [];
  for (let i = 0; i < 45; i++) {
    particles.push(new SpaceParticle(canvas.width, canvas.height));
  }
  
  // Layer 4: Distant rotating galaxies
  galaxies = [];
  for (let i = 0; i < 3; i++) {
    galaxies.push(new DistantGalaxy(canvas.width, canvas.height));
  }
  
  // Layer 5: Shooting stars
  shootingStars = [
    new ShootingStar(canvas.width, canvas.height),
    new ShootingStar(canvas.width, canvas.height)
  ];
  
  // Start loop
  requestAnimationFrame(loopUniverseBackground);
}

function resizeCanvas() {
  if (canvas) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
}

function triggerVictoryConfetti() {
  activeVictoryConfetti = true;
  confettiParticles = [];
  const startX = canvas.width / 2;
  const startY = canvas.height / 2;
  for (let i = 0; i < 150; i++) {
    confettiParticles.push(new ConfettiParticle(startX, startY));
  }
}

function loopUniverseBackground() {
  if (!ctx || !canvas) return;
  
  // Clear canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Background gradient: Deep Space Black to Dark Nebula Blue/Purple
  const spaceGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  spaceGrad.addColorStop(0, "#050816");
  spaceGrad.addColorStop(0.5, "#0b0c20");
  spaceGrad.addColorStop(1, "#050816");
  ctx.fillStyle = spaceGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Layer 2: Simulated Slow Floating Nebula Clouds (Drawing massive gaseous blobs)
  drawNebulaClouds();
  
  // Draw and update galaxies (Layer 4)
  galaxies.forEach(gal => {
    gal.update();
    gal.draw(ctx);
  });
  
  // Draw and update stars (Layer 1)
  stars.forEach(star => {
    star.update(canvas.width, canvas.height);
    star.draw(ctx);
  });
  
  // Draw and update particles (Layer 3)
  particles.forEach(p => {
    p.update(canvas.width, canvas.height);
    p.draw(ctx);
  });
  
  // Draw and update shooting stars (Layer 5)
  shootingStars.forEach(s => {
    s.update();
    s.draw(ctx);
  });
  
  // Draw victory confetti if active
  if (activeVictoryConfetti) {
    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.update();
      p.draw(ctx);
      if (p.alpha <= 0) {
        confettiParticles.splice(i, 1);
      }
    }
    if (confettiParticles.length === 0) {
      activeVictoryConfetti = false;
    }
  }
  
  requestAnimationFrame(loopUniverseBackground);
}

// Simple floating nebula graphics renderer
let nebulaTime = 0;
function drawNebulaClouds() {
  nebulaTime += 0.001;
  const cx1 = canvas.width * 0.25 + Math.sin(nebulaTime) * 80;
  const cy1 = canvas.height * 0.35 + Math.cos(nebulaTime) * 60;
  const r1 = 300 + Math.sin(nebulaTime * 2) * 50;
  
  const cx2 = canvas.width * 0.75 + Math.cos(nebulaTime * 0.7) * 90;
  const cy2 = canvas.height * 0.65 + Math.sin(nebulaTime * 0.7) * 70;
  const r2 = 350 + Math.cos(nebulaTime * 1.5) * 60;

  ctx.save();
  ctx.globalCompositeOperation = "screen";
  
  // Cloud 1: Soft Purple Nebula
  const grad1 = ctx.createRadialGradient(cx1, cy1, 10, cx1, cy1, r1);
  grad1.addColorStop(0, "rgba(139, 92, 246, 0.08)");
  grad1.addColorStop(0.5, "rgba(26, 79, 255, 0.04)");
  grad1.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad1;
  ctx.beginPath();
  ctx.arc(cx1, cy1, r1, 0, Math.PI * 2);
  ctx.fill();
  
  // Cloud 2: Cosmic Blue / Pink Nebula
  const grad2 = ctx.createRadialGradient(cx2, cy2, 10, cx2, cy2, r2);
  grad2.addColorStop(0, "rgba(236, 72, 153, 0.05)"); // pink hue
  grad2.addColorStop(0.4, "rgba(0, 229, 255, 0.04)");
  grad2.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad2;
  ctx.beginPath();
  ctx.arc(cx2, cy2, r2, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.restore();
}


// --- DYNAMIC MISSION INITIALIZER (Selects 7 random planets and builds 10 random questions) ---
function initializeMission() {
  gameState.visitedPlanets.clear();
  gameState.unlockedHints.clear();
  gameState.quizScore = 0;
  gameState.currentQuestionIndex = 0;
  gameState.quizHintsUsed = 0;
  gameState.activePlanetIndex = 0;
  
  // 1. Shuffle and pick 7 planets from EXOPLANETS_DATABASE
  const shuffled = [...EXOPLANETS_DATABASE].sort(() => 0.5 - Math.random());
  gameState.selectedPlanets = shuffled.slice(0, 7);
  
  // 2. Generate 10 quiz questions dynamically based on these selected planets
  generateDynamicQuestions();
}

function generateDynamicQuestions() {
  const planets = gameState.selectedPlanets;
  const questions = [];
  
  // Create 10 questions. We cycle (i % 7) to guarantee each of the 7 selected planets is tested.
  for (let i = 0; i < 10; i++) {
    const targetPlanet = planets[i % 7];
    const category = Math.floor(Math.random() * 5); // 5 types of questions
    
    let questionText = "";
    let correctAnswerValue = "";
    let wrongAnswerValues = [];
    let clue = "";
    
    if (category === 0) {
      // Distance Question
      questionText = `According to exoplanetary telemetry, how far away from Earth is the planet ${targetPlanet.name}?`;
      correctAnswerValue = targetPlanet.distance;
      wrongAnswerValues = planets.filter(p => p.id !== targetPlanet.id).map(p => p.distance);
      
      const numDist = parseInt(targetPlanet.distance.replace(/,/g, ''));
      if (numDist < 50) {
        clue = "This planet is relatively close to our Solar System, located under 50 light-years away.";
      } else if (numDist > 500) {
        clue = "This system resides deep in the outer cosmic void, located more than 500 light-years away.";
      } else {
        clue = "Check the intermediate readings. This world is situated between 50 and 500 light-years away.";
      }
    } else if (category === 1) {
      // Temperature Question
      questionText = `What is the estimated average temperature of the world ${targetPlanet.name}?`;
      correctAnswerValue = targetPlanet.temperature;
      wrongAnswerValues = planets.filter(p => p.id !== targetPlanet.id).map(p => p.temperature);
      
      const isHot = targetPlanet.temperature.includes("Hot") || targetPlanet.temperature.includes("Molten") || targetPlanet.temperature.includes("Scorching") || parseInt(targetPlanet.temperature) > 100;
      const isCold = targetPlanet.temperature.includes("Chilly") || targetPlanet.temperature.includes("Frozen") || parseInt(targetPlanet.temperature) < -20;
      
      if (isHot) {
        clue = "Atmospheric scans indicate extreme heat, well above the melting point of lead.";
      } else if (isCold) {
        clue = "Thermal readouts show sub-zero glacial conditions, freezing enough to crystallize atmospheric gases.";
      } else {
        clue = "Scanners show a temperate range, relatively close to room temperature or average Earth climates.";
      }
    } else if (category === 2) {
      // Star Type Question
      questionText = `Which type of host star does the exoplanet ${targetPlanet.name} orbit?`;
      correctAnswerValue = targetPlanet.starType;
      wrongAnswerValues = planets.filter(p => p.id !== targetPlanet.id).map(p => p.starType);
      
      if (targetPlanet.starType.includes("Red Dwarf")) {
        clue = "The host star is a small, dim, cool red dwarf star (M-type).";
      } else if (targetPlanet.starType.includes("Sun") || targetPlanet.starType.includes("Yellow Dwarf")) {
        clue = "This planet orbits a yellow dwarf (G-type) star, very similar to our own Sun.";
      } else if (targetPlanet.starType.includes("Orange Dwarf")) {
        clue = "The star is a stable, orange dwarf host (K-type), slightly cooler than the Sun.";
      } else if (targetPlanet.starType.includes("Pulsar") || targetPlanet.starType.includes("Neutron")) {
        clue = "It orbits a dead, rapidly spinning pulsar core that emits sweeping beams of radiation.";
      } else {
        clue = "Check the solar classification: it orbits a dwarf main-sequence star.";
      }
    } else if (category === 3) {
      // Habitability Question
      questionText = `What is the habitability profile and scanner classification of ${targetPlanet.name}?`;
      correctAnswerValue = targetPlanet.habitability;
      wrongAnswerValues = planets.filter(p => p.id !== targetPlanet.id).map(p => p.habitability);
      
      if (targetPlanet.habitability.includes("High") || targetPlanet.habitability.includes("Exceptional")) {
        clue = "Telemetry points to high geological activity, a solid rocky core, and strong liquid water potential.";
      } else if (targetPlanet.habitability.includes("Moderate") || targetPlanet.habitability.includes("Potential")) {
        clue = "It sits inside a habitable corridor but faces major environmental threats, like stellar radiation flares.";
      } else {
        clue = "Scanner reads zero or extremely low habitability due to highly toxic, high-pressure, or radiated envelopes.";
      }
    } else {
      // Special Fact / Clue Question
      questionText = `Which exoplanet in the current log is characterized by the description: "${targetPlanet.tagline}"?`;
      correctAnswerValue = targetPlanet.name;
      wrongAnswerValues = planets.filter(p => p.id !== targetPlanet.id).map(p => p.name);
      clue = targetPlanet.hint;
    }
    
    // Deduplicate wrong options and shuffle
    wrongAnswerValues = [...new Set(wrongAnswerValues)].filter(v => v !== correctAnswerValue);
    while (wrongAnswerValues.length < 3) {
      wrongAnswerValues.push("Telemetry Unavailable");
    }
    wrongAnswerValues.sort(() => 0.5 - Math.random());
    const finalWrongOptions = wrongAnswerValues.slice(0, 3);
    
    const options = [correctAnswerValue, ...finalWrongOptions];
    options.sort(() => 0.5 - Math.random());
    const correctIndex = options.indexOf(correctAnswerValue);
    
    questions.push({
      id: i + 1,
      question: questionText,
      options: options,
      correctAnswer: correctIndex,
      planetId: targetPlanet.id,
      clue: clue
    });
  }
  
  gameState.quizQuestions = questions;
}

// --- SCREEN ROUTING STATE CONTROLS ---
function switchScreen(screenId, pushToHistory = true) {
  // Play hover button click on transitions
  playHoverSFX();
  
  // Fade active screen out
  const currentActive = document.querySelector(".screen.active");
  if (currentActive) {
    currentActive.classList.remove("active");
  }
  
  // Activate selected screen
  const targetScreen = document.getElementById(screenId);
  if (targetScreen) {
    targetScreen.classList.add("active");
    gameState.currentScreen = screenId.replace("-screen", "");
  }
  
  // Trigger specialized setups
  if (screenId === "learning-screen") {
    setupLearningScreen();
  } else if (screenId === "quiz-screen") {
    startQuizMission();
  } else if (screenId === "results-screen") {
    setupResultsScreen();
  }

  // Manage browser history integration
  if (pushToHistory) {
    if (screenId === "results-screen") {
      window.history.replaceState({ screenId: screenId }, "", "");
    } else {
      window.history.pushState({ screenId: screenId }, "", "");
    }
  }
}


// --- LEARNING DASHBOARD MODULE ---
function setupLearningScreen() {
  const tabsContainer = document.getElementById("planet-tabs-list");
  tabsContainer.innerHTML = "";
  
  gameState.selectedPlanets.forEach((planet, index) => {
    const isVisited = gameState.visitedPlanets.has(planet.id);
    const btn = document.createElement("button");
    btn.className = `planet-tab-btn ${index === gameState.activePlanetIndex ? 'active' : ''}`;
    btn.setAttribute("aria-label", `Review exoplanet data for ${planet.name}`);
    
    // Custom inline visual style representing the planet type
    btn.innerHTML = `
      <div class="planet-tab-thumbnail ${planet.visualType}-texture"></div>
      <div class="planet-tab-info">
        <span class="tab-planet-name">${planet.name}</span>
        <span class="tab-planet-tag">${planet.tagline}</span>
      </div>
    `;
    
    btn.addEventListener("click", () => {
      gameState.activePlanetIndex = index;
      playHoverSFX();
      renderActivePlanet();
      
      // Update tabs highlights
      document.querySelectorAll(".planet-tab-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });
    
    btn.addEventListener("mouseenter", () => {
      playHoverSFX();
    });
    
    tabsContainer.appendChild(btn);
  });
  
  renderActivePlanet();
}

function renderActivePlanet() {
  const planet = gameState.selectedPlanets[gameState.activePlanetIndex];
  if (!planet) return;
  
  // Record visit
  gameState.visitedPlanets.add(planet.id);
  
  // UI nodes update
  document.getElementById("active-planet-name").innerText = planet.name;
  document.getElementById("active-planet-tagline").innerText = planet.tagline;
  document.getElementById("active-planet-distance").innerText = planet.distance;
  document.getElementById("active-planet-temp").innerText = planet.temperature;
  document.getElementById("active-planet-star").innerText = planet.starType;
  document.getElementById("active-planet-habitability").innerText = planet.habitability;
  
  // Habitability rating badge
  const habitabilityBadge = document.getElementById("habitability-badge");
  habitabilityBadge.innerText = planet.habitability;
  if (planet.habitability.includes("Zero") || planet.habitability.includes("Hostile") || planet.habitability.includes("Low")) {
    habitabilityBadge.className = "habitability-badge low";
  } else {
    habitabilityBadge.className = "habitability-badge";
  }
  
  // Render bullets
  const factsList = document.getElementById("active-planet-facts-list");
  factsList.innerHTML = "";
  planet.facts.forEach(fact => {
    const li = document.createElement("li");
    li.innerText = fact;
    factsList.appendChild(li);
  });
  
  // Render visualizer shader variables
  const sphere = document.getElementById("active-planet-sphere");
  sphere.className = `planet-sphere-3d ${planet.visualType}-texture`;
  
  // Reset Hint display state
  const hintContentBox = document.getElementById("hint-content-box");
  const hintTriggerBtn = document.getElementById("reveal-hint-btn");
  
  hintContentBox.classList.remove("visible");
  
  if (gameState.unlockedHints.has(planet.id)) {
    hintTriggerBtn.innerHTML = "<span>💡</span> COSMIC HINT: DECODED";
    document.getElementById("active-planet-hint-text").innerText = planet.hint;
    hintContentBox.classList.add("visible");
  } else {
    hintTriggerBtn.innerHTML = "<span>💡</span> DECODE COSMIC HINT";
  }
  
  // Show Launch Quiz Button (always available from the start)
  const launchQuizBtn = document.getElementById("launch-quiz-btn");
  launchQuizBtn.style.display = "block";
  launchQuizBtn.classList.add("pulse-btn");
}

// 3D Card Hover Tilt Effect
function registerTiltEffect() {
  const card = document.getElementById("tilt-visualizer-card");
  if (!card) return;
  
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // x coordinate inside element
    const y = e.clientY - rect.top;  // y coordinate inside element
    
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    // Rotate scaling factor
    const rotateX = ((centerY - y) / centerY) * 15; // max 15 degrees
    const rotateY = ((x - centerX) / centerX) * 15;
    
    card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    
    const sphere = document.getElementById("active-planet-sphere");
    if (sphere) {
      sphere.style.transform = `translateZ(60px) rotateY(${rotateY * 0.5}deg) rotateX(${rotateX * 0.5}deg)`;
    }
  });
  
  card.addEventListener("mouseleave", () => {
    card.style.transform = "rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)";
    const sphere = document.getElementById("active-planet-sphere");
    if (sphere) {
      sphere.style.transform = "translateZ(50px) rotateX(0deg) rotateY(0deg)";
    }
  });
}


// --- QUIZ MISSION LOGIC ---
function startQuizMission() {
  gameState.quizScore = 0;
  gameState.currentQuestionIndex = 0;
  gameState.quizHintsUsed = 0;
  
  renderCurrentQuestion();
}

function renderCurrentQuestion() {
  const currentQuestion = gameState.quizQuestions[gameState.currentQuestionIndex];
  if (!currentQuestion) {
    switchScreen("results-screen");
    return;
  }
  
  // Update HUD
  document.getElementById("quiz-node-num").innerText = `Q. ${String(gameState.currentQuestionIndex + 1).padStart(2, '0')} / ${gameState.quizQuestions.length}`;
  document.getElementById("quiz-score-val").innerText = gameState.quizScore;
  document.getElementById("quiz-hints-inventory").innerText = `${gameState.unlockedHints.size} / ${gameState.selectedPlanets.length}`;
  
  // Progress bar
  const progressPercent = (gameState.currentQuestionIndex / gameState.quizQuestions.length) * 100;
  document.getElementById("quiz-progress-bar").style.width = `${progressPercent}%`;
  
  // Set question text
  document.getElementById("quiz-question-text").innerText = currentQuestion.question;
  
  // Render options grid
  const optionsContainer = document.getElementById("quiz-options-container");
  optionsContainer.innerHTML = "";
  
  currentQuestion.options.forEach((optionText, idx) => {
    const button = document.createElement("button");
    button.className = "option-btn";
    button.setAttribute("aria-label", `Option ${String.fromCharCode(65 + idx)}: ${optionText}`);
    button.innerHTML = `
      <span class="option-letter">${String.fromCharCode(65 + idx)}</span>
      <span class="option-label">${optionText}</span>
    `;
    
    button.addEventListener("click", () => selectQuizAnswer(idx, button));
    button.addEventListener("mouseenter", () => playHoverSFX());
    optionsContainer.appendChild(button);
  });
  
  // Reset diagnostic hint drawer
  const hintDisplay = document.getElementById("quiz-hint-display");
  const requestHintBtn = document.getElementById("quiz-request-hint-btn");
  
  hintDisplay.innerText = "Need assistance? You can request a diagnostic clue.";
  requestHintBtn.disabled = false;
  requestHintBtn.innerText = "Decode Clue (-2 Points)";
}

function selectQuizAnswer(selectedIndex, buttonNode) {
  const currentQuestion = gameState.quizQuestions[gameState.currentQuestionIndex];
  const correctIdx = currentQuestion.correctAnswer;
  
  // Disable option clicks immediately to prevent double submissions
  const allButtons = document.querySelectorAll(".option-btn");
  allButtons.forEach(btn => btn.classList.add("disabled"));
  
  if (selectedIndex === correctIdx) {
    // Correct
    buttonNode.classList.add("correct");
    gameState.quizScore += 10;
    playCorrectSFX();
  } else {
    // Incorrect
    buttonNode.classList.add("wrong");
    playWrongSFX();
    
    // Highlight correct answer in green
    if (allButtons[correctIdx]) {
      allButtons[correctIdx].classList.add("correct");
    }
  }
  
  // Refresh HUD score immediately
  document.getElementById("quiz-score-val").innerText = gameState.quizScore;
  
  // Wait 1.8 seconds, then move forward
  setTimeout(() => {
    gameState.currentQuestionIndex++;
    renderCurrentQuestion();
  }, 1800);
}

function handleQuizRequestHint() {
  const currentQuestion = gameState.quizQuestions[gameState.currentQuestionIndex];
  if (!currentQuestion) return;
  
  // Apply point penalty
  gameState.quizScore -= 2;
  gameState.quizHintsUsed++;
  playHoverSFX();
  
  // Update HUD
  document.getElementById("quiz-score-val").innerText = gameState.quizScore;
  
  // Display clue
  const hintDisplay = document.getElementById("quiz-hint-display");
  hintDisplay.innerText = currentQuestion.clue;
  
  // Disable hint trigger for current question
  const requestHintBtn = document.getElementById("quiz-request-hint-btn");
  requestHintBtn.disabled = true;
  requestHintBtn.innerText = "Clue Decoded";
}


// --- MISSION RESULTS REPORT ---
function setupResultsScreen() {
  const finalScore = Math.max(0, gameState.quizScore);
  const scoreCounter = document.getElementById("results-score-num");
  
  // Animate counter upwards
  let count = 0;
  scoreCounter.innerText = "0";
  const interval = setInterval(() => {
    if (count >= finalScore) {
      clearInterval(interval);
      scoreCounter.innerText = finalScore;
    } else {
      count += Math.ceil((finalScore - count) * 0.15) || 1;
      scoreCounter.innerText = count;
    }
  }, 35);
  
  // Evaluate Rank Badge
  let rankTitle = "";
  let rankDesc = "";
  let badgeColor = "";
  let badgeSvgContent = "";
  
  if (finalScore <= 40) {
    rankTitle = "Space Cadet";
    rankDesc = "Your journey is just starting, cadet. Review the telescope records, master exoplanetary atmospheres, and try the simulation again.";
    badgeColor = "#D65A31";
    badgeSvgContent = `
      <!-- Space Cadet Bronze Shield -->
      <circle cx="50" cy="50" r="45" fill="rgba(214, 90, 49, 0.15)" stroke="#D65A31" stroke-width="3" />
      <polygon points="50,15 80,35 80,75 50,90 20,75 20,35" fill="none" stroke="#D65A31" stroke-width="2" />
      <path d="M50,28 L38,68 L62,68 Z" fill="#D65A31" opacity="0.8" />
    `;
  } else if (finalScore <= 60) {
    rankTitle = "Planet Explorer";
    rankDesc = "Impressive effort. You've mapped several star systems. A closer examination of the planetary statistics will unlock further achievements.";
    badgeColor = "#C0C0C0";
    badgeSvgContent = `
      <!-- Planet Explorer Silver Wings -->
      <circle cx="50" cy="50" r="45" fill="rgba(192, 192, 192, 0.1)" stroke="#C0C0C0" stroke-width="3" />
      <path d="M15,50 Q30,30 50,50 Q70,30 85,50 Q70,70 50,50 Q30,70 15,50 Z" fill="none" stroke="#C0C0C0" stroke-width="2" />
      <circle cx="50" cy="50" r="16" fill="rgba(192, 192, 192, 0.3)" stroke="#FFFFFF" stroke-width="2" />
    `;
  } else if (finalScore <= 80) {
    rankTitle = "Exoplanet Researcher";
    rankDesc = "Outstanding. Your scientific understanding of gravity gradients, hydrogen envelopes, and glass rain is highly recognized by the NASA board.";
    badgeColor = "#00E5FF";
    badgeSvgContent = `
      <!-- Exoplanet Researcher Gold Grid -->
      <circle cx="50" cy="50" r="45" fill="rgba(0, 229, 255, 0.1)" stroke="#00E5FF" stroke-width="3" />
      <line x1="50" y1="5" x2="50" y2="95" stroke="#00E5FF" stroke-width="1" stroke-dasharray="3,3" />
      <line x1="5" y1="50" x2="95" y2="50" stroke="#00E5FF" stroke-width="1" stroke-dasharray="3,3" />
      <circle cx="50" cy="50" r="28" fill="none" stroke="#00E5FF" stroke-width="2" />
      <circle cx="35" cy="35" r="5" fill="#00E5FF" />
      <circle cx="65" cy="65" r="5" fill="#00E5FF" />
    `;
  } else {
    rankTitle = "Galactic Scientist";
    rankDesc = "Phenomenal! An absolute master of astrophysics. You successfully evaluated the habitability profiles of the cosmos with zero error margin.";
    badgeColor = "#8B5CF6";
    badgeSvgContent = `
      <!-- Galactic Scientist Purple Nebula Star -->
      <circle cx="50" cy="50" r="45" fill="rgba(139, 92, 246, 0.15)" stroke="#8B5CF6" stroke-width="3" />
      <circle cx="50" cy="50" r="28" fill="none" stroke="#8B5CF6" stroke-width="1" stroke-dasharray="4,2" />
      <path d="M50,18 L58,38 L78,38 L62,50 L68,70 L50,58 L32,70 L38,50 L22,38 L42,38 Z" fill="#8B5CF6" stroke="#FFFFFF" stroke-width="1.5" />
    `;
  }
  
  // Render badge attributes
  document.getElementById("results-badge-title").innerText = rankTitle;
  document.getElementById("results-badge-title").style.color = badgeColor;
  document.getElementById("results-badge-desc").innerText = rankDesc;
  
  const badgeSvg = document.getElementById("badge-svg");
  badgeSvg.innerHTML = badgeSvgContent;
  badgeSvg.style.filter = `drop-shadow(0 0 18px ${badgeColor})`;
  
  // Trigger Audio Complete Fanfare
  playCompleteSFX();
  
  // Trigger Canvas Star Confetti explosions!
  triggerVictoryConfetti();
}

function handleRestartMission() {
  // Regenerate new selection of 7 planets and 10 questions for the new mission
  initializeMission();
  switchScreen("landing-screen");
}


// --- EVENT LISTENERS & USER INPUT BINDINGS ---
function initEventBindings() {
  
  // Back buttons
  document.getElementById("learning-back-btn").addEventListener("click", () => {
    window.history.back();
  });
  
  document.getElementById("quiz-back-btn").addEventListener("click", () => {
    window.history.back();
  });

  // Audio toggle button
  document.getElementById("toggle-music-btn").addEventListener("click", () => {
    toggleMusic();
  });
  
  // Landing: Begin button
  document.getElementById("begin-exploration-btn").addEventListener("click", () => {
    initAudio();
    startAmbientMusic();
    switchScreen("learning-screen");
  });
  
  // Learning: Reveal clue lightbulb
  document.getElementById("reveal-hint-btn").addEventListener("click", () => {
    const currentPlanet = gameState.selectedPlanets[gameState.activePlanetIndex];
    if (!currentPlanet) return;
    
    // Add to unlocked
    gameState.unlockedHints.add(currentPlanet.id);
    
    // Update hint layout
    document.getElementById("reveal-hint-btn").innerHTML = "<span>💡</span> COSMIC HINT: DECODED";
    document.getElementById("active-planet-hint-text").innerText = currentPlanet.hint;
    document.getElementById("hint-content-box").classList.add("visible");
    
    // Play sci-fi notification chime
    playHoverSFX();
  });
  
  // Learning: Start Quiz CTA
  document.getElementById("launch-quiz-btn").addEventListener("click", () => {
    switchScreen("quiz-screen");
  });
  
  // Quiz: Request Hint
  document.getElementById("quiz-request-hint-btn").addEventListener("click", () => {
    handleQuizRequestHint();
  });
  
  // Results: Reset game CTA
  document.getElementById("restart-mission-btn").addEventListener("click", () => {
    handleRestartMission();
  });
  
  // Setup 3D rotation tilt
  registerTiltEffect();
  
  // Bind Keyboard Inputs
  window.addEventListener("keydown", (e) => {
    const key = e.key.toUpperCase();
    
    // Handle globally
    if (key === "M") {
      e.preventDefault();
      toggleMusic();
    }
    
    // LANDING SCREEN CONTROLS
    if (gameState.currentScreen === "landing") {
      if (e.key === "Enter") {
        e.preventDefault();
        initAudio();
        startAmbientMusic();
        switchScreen("learning-screen");
      }
    }
    
    // LEARNING SCREEN CONTROLS
    else if (gameState.currentScreen === "learning") {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex = (gameState.activePlanetIndex + 1) % gameState.selectedPlanets.length;
        document.querySelectorAll(".planet-tab-btn")[nextIndex].click();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = (gameState.activePlanetIndex - 1 + gameState.selectedPlanets.length) % gameState.selectedPlanets.length;
        document.querySelectorAll(".planet-tab-btn")[prevIndex].click();
      } else if (key === "H") {
        e.preventDefault();
        document.getElementById("reveal-hint-btn").click();
      } else if (e.key === "Enter") {
        const launchBtn = document.getElementById("launch-quiz-btn");
        if (launchBtn && launchBtn.style.display !== "none") {
          e.preventDefault();
          switchScreen("quiz-screen");
        }
      }
    }
    
    // QUIZ SCREEN CONTROLS
    else if (gameState.currentScreen === "quiz") {
      const optionButtons = document.querySelectorAll(".option-btn:not(.disabled)");
      if (optionButtons.length > 0) {
        if (e.key === "1" && optionButtons[0]) {
          e.preventDefault();
          optionButtons[0].click();
        } else if (e.key === "2" && optionButtons[1]) {
          e.preventDefault();
          optionButtons[1].click();
        } else if (e.key === "3" && optionButtons[2]) {
          e.preventDefault();
          optionButtons[2].click();
        } else if (e.key === "4" && optionButtons[3]) {
          e.preventDefault();
          optionButtons[3].click();
        }
      }
      
      if (key === "H") {
        const hintBtn = document.getElementById("quiz-request-hint-btn");
        if (hintBtn && !hintBtn.disabled) {
          e.preventDefault();
          hintBtn.click();
        }
      }
    }
    
    // RESULTS SCREEN CONTROLS
    else if (gameState.currentScreen === "results") {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
        handleRestartMission();
      }
    }
  });
}

// Start Universe Setup on Window Load
window.addEventListener("DOMContentLoaded", () => {
  initializeMission(); // Pick random 7 planets and generate 10 questions at start
  initCanvasBackground();
  initLocalAudio(); // Attempt to load assets/ambient_music.mp3
  initEventBindings();
  
  // Set initial history state for landing screen
  window.history.replaceState({ screenId: "landing-screen" }, "", "");

  // Listen for browser Back/Forward navigation
  window.addEventListener("popstate", (event) => {
    if (event.state && event.state.screenId) {
      // Prompt warning if leaving the quiz
      if (gameState.currentScreen === "quiz" && event.state.screenId !== "quiz-screen") {
        const confirmAbort = confirm("Are you sure you want to abort the quiz? Your progress will be lost.");
        if (!confirmAbort) {
          // Push quiz-screen state back onto history so history matches the visual state
          window.history.pushState({ screenId: "quiz-screen" }, "", "");
          return;
        }
      }
      switchScreen(event.state.screenId, false);
    }
  });
});
