/* ===========================
   SPEAKUP - APP LOGIC v2
   Habla • Aprende • Crece
=========================== */

// ---- DATA ----
const PHRASES = {
  basic: [
    { text: "Hello, how are you?",         translation: "Hola, ¿cómo estás?" },
    { text: "My name is...",               translation: "Mi nombre es..." },
    { text: "Good morning!",               translation: "¡Buenos días!" },
    { text: "Thank you very much.",        translation: "Muchas gracias." },
    { text: "Nice to meet you.",           translation: "Mucho gusto en conocerte." },
  ],
  intermediate: [
    { text: "I would like a cup of coffee, please.", translation: "Quisiera una taza de café, por favor." },
    { text: "Could you repeat that, please?",        translation: "¿Podría repetir eso, por favor?" },
    { text: "I don't understand what you mean.",     translation: "No entiendo lo que quieres decir." },
    { text: "What time does the store close?",       translation: "¿A qué hora cierra la tienda?" },
    { text: "I've been studying English for a year.",translation: "He estado estudiando inglés por un año." },
  ],
  advanced: [
    { text: "I should've told you earlier, shouldn't I?",          translation: "Debí haberte dicho antes, ¿verdad?" },
    { text: "She's been working here longer than anyone else.",    translation: "Ella ha trabajado aquí más que nadie." },
    { text: "It doesn't matter how hard it gets, keep pushing.",  translation: "No importa qué tan difícil se ponga, sigue adelante." },
    { text: "They wouldn't have known unless we'd told them.",    translation: "No habrían sabido a menos que les hubiéramos dicho." },
    { text: "The more you practice, the better you'll become.",   translation: "Cuanto más practiques, mejor te volverás." },
  ],
};

const LEVEL_INFO = {
  basic:        { label: "Nivel Básico",     emoji: "🌱" },
  intermediate: { label: "Nivel Intermedio", emoji: "🚀" },
  advanced:     { label: "Nivel Avanzado",   emoji: "⚡" },
};

// ---- STATE ----
let currentLevel    = "basic";
let currentIndex    = 0;
let isRecording     = false;
let recognition     = null;
let totalScore      = 0;
let transcribedText = "";

// ---- NAVIGATION ----
function goTo(screenId) {
  const current = document.querySelector(".screen.active");
  const next    = document.getElementById(screenId);
  if (!next || current === next) return;

  if (current) {
    current.classList.add("exit");
    setTimeout(() => {
      current.classList.remove("active", "exit");
      current.style.display = "none";
    }, 350);
  }

  setTimeout(() => {
    next.style.display = "flex";
    requestAnimationFrame(() => next.classList.add("active"));
  }, current ? 100 : 0);
}

// ---- LEVEL SELECTION ----
function selectLevel(level) {
  startLevel(level);
}

function startLevel(level) {
  currentLevel = level;
  currentIndex = 0;
  totalScore   = 0;

  const info = LEVEL_INFO[level];
  document.getElementById("level-label").textContent       = info.label;
  document.getElementById("level-emoji-label").textContent = info.emoji;

  loadPhrase();
  goTo("screen-practice");
}

function loadPhrase() {
  const phrases = PHRASES[currentLevel];
  const phrase  = phrases[currentIndex];

  document.getElementById("phrase-text").textContent       = phrase.text;
  document.getElementById("phrase-translation").textContent = phrase.translation;
  document.getElementById("progress-text").textContent     = `${currentIndex + 1}/${phrases.length}`;
  document.getElementById("progress-bar").style.width      = `${((currentIndex + 1) / phrases.length) * 100}%`;

  // Reset UI
  document.getElementById("transcript-box").style.display = "none";
  document.getElementById("ai-loading").style.display     = "none";
  document.getElementById("transcript-text").textContent  = "";
  document.getElementById("record-hint").textContent      = "Toca el botón y habla claramente";
  document.getElementById("waveform").classList.remove("active");
  document.getElementById("record-ripple").classList.remove("active");

  const btn = document.getElementById("btn-record");
  btn.classList.remove("recording");
  document.getElementById("record-label").textContent = "Grabar";
}

// ---- LISTEN PHRASE ----
function listenPhrase() {
  const phrase = PHRASES[currentLevel][currentIndex];
  const btn    = document.getElementById("btn-listen");
  btn.disabled      = true;
  btn.style.opacity = "0.6";

  const utterance = new SpeechSynthesisUtterance(phrase.text);
  utterance.lang  = "en-US";
  utterance.rate  = 0.85;
  utterance.pitch = 1;

  utterance.onend = () => {
    btn.disabled      = false;
    btn.style.opacity = "1";
  };

  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

// ---- RECORDING ----
function toggleRecord() {
  isRecording ? stopRecording() : startRecording();
}

function startRecording() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Tu navegador no soporta reconocimiento de voz. Usa Chrome o Edge.");
    return;
  }

  recognition               = new SpeechRecognition();
  recognition.lang          = "en-US";
  recognition.interimResults = true;
  recognition.continuous    = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isRecording = true;
    document.getElementById("btn-record").classList.add("recording");
    document.getElementById("record-label").textContent = "Detener";
    document.getElementById("record-hint").textContent  = "🎤 Escuchando... habla ahora";
    document.getElementById("waveform").classList.add("active");
    document.getElementById("record-ripple").classList.add("active");
    document.getElementById("transcript-box").style.display = "none";
  };

  recognition.onresult = (event) => {
    const interim = Array.from(event.results)
      .map(r => r[0].transcript).join("");
    document.getElementById("transcript-text").textContent  = interim;
    document.getElementById("transcript-box").style.display = "block";

    if (event.results[event.results.length - 1].isFinal) {
      transcribedText = interim;
    }
  };

  recognition.onend = () => {
    isRecording = false;
    document.getElementById("btn-record").classList.remove("recording");
    document.getElementById("record-label").textContent = "Grabar";
    document.getElementById("record-hint").textContent  = "Toca el botón y habla claramente";
    document.getElementById("waveform").classList.remove("active");
    document.getElementById("record-ripple").classList.remove("active");

    if (transcribedText.trim()) {
      evaluatePronunciation(transcribedText);
    }
  };

  recognition.onerror = (event) => {
    isRecording = false;
    document.getElementById("btn-record").classList.remove("recording");
    document.getElementById("record-label").textContent = "Grabar";
    document.getElementById("waveform").classList.remove("active");
    document.getElementById("record-ripple").classList.remove("active");

    if (event.error === "not-allowed") {
      alert("❌ Micrófono bloqueado. Por favor permite el acceso al micrófono.");
    } else if (event.error !== "aborted") {
      alert("Error al grabar: " + event.error);
    }
  };

  transcribedText = "";
  recognition.start();
}

function stopRecording() {
  if (recognition) recognition.stop();
}

// ---- AI EVALUATION ----
async function evaluatePronunciation(transcript) {
  const phrase = PHRASES[currentLevel][currentIndex];

  document.getElementById("ai-loading").style.display     = "flex";
  document.getElementById("transcript-box").style.display = "block";
  document.getElementById("transcript-text").textContent  = transcript;

  try {
    // Llama al backend de Vercel (no expone la API key)
    const response = await fetch("/api/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetPhrase: phrase.text,
        transcript:   transcript,
        level:        currentLevel,
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error || "Error del servidor");
    }

    const data    = await response.json();
    const rawText = data.content[0].text.trim();

    let result;
    try {
      result = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      result = match ? JSON.parse(match[0]) : null;
    }

    if (!result) throw new Error("Respuesta inválida de la IA");

    totalScore += result.score;
    showFeedback(result, phrase.text, transcript);

  } catch (error) {
    document.getElementById("ai-loading").style.display = "none";
    console.error("Error:", error);

    // Fallback: evaluación básica sin API
    const fallback = basicEvaluation(phrase.text, transcript);
    totalScore += fallback.score;
    showFeedback(fallback, phrase.text, transcript);
  }
}

// Evaluación básica de respaldo (sin API)
function basicEvaluation(target, transcript) {
  const t1      = target.toLowerCase().replace(/[^a-z\s]/g, "");
  const t2      = transcript.toLowerCase().replace(/[^a-z\s]/g, "");
  const words1  = t1.split(" ");
  const words2  = t2.split(" ");
  const matches = words1.filter(w => words2.includes(w)).length;
  const score   = Math.round((matches / words1.length) * 100);

  let title, emoji, feedback;
  if (score >= 80) {
    title    = "¡Excelente trabajo!";
    emoji    = "🎉";
    feedback = "¡Lo hiciste muy bien! Tu pronunciación fue clara y precisa. Sigue practicando así para mejorar aún más tu fluidez.";
  } else if (score >= 60) {
    title    = "¡Bien hecho!";
    emoji    = "👍";
    feedback = "Buena pronunciación en general. Algunas palabras necesitan un poco más de práctica. ¡Inténtalo de nuevo!";
  } else if (score >= 40) {
    title    = "¡Sigue intentando!";
    emoji    = "💪";
    feedback = "Vas por buen camino. Escucha la pronunciación correcta y repite varias veces. ¡Tú puedes mejorar!";
  } else {
    title    = "¡No te rindas!";
    emoji    = "🌟";
    feedback = "La práctica hace al maestro. Escucha cuidadosamente la pronunciación y repite despacio. ¡Cada intento cuenta!";
  }

  return { score, title, emoji, feedback };
}

// ---- SHOW FEEDBACK ----
function showFeedback(result, targetPhrase, saidPhrase) {
  document.getElementById("ai-loading").style.display = "none";

  document.getElementById("score-number").textContent     = result.score;
  document.getElementById("score-title").textContent      = result.title;
  document.getElementById("score-emoji").textContent      = result.emoji;
  document.getElementById("fb-said").textContent          = saidPhrase || "—";
  document.getElementById("fb-target").textContent        = targetPhrase;
  document.getElementById("ai-feedback-text").textContent = result.feedback;

  // Animar arco del score
  const arc          = document.getElementById("score-arc");
  const circumference = 326.7;
  arc.style.transition      = "stroke-dashoffset 1s ease";
  arc.style.strokeDashoffset = circumference - (result.score / 100) * circumference;

  // Animar número
  animateNumber("score-number", 0, result.score, 1000);

  const isLast  = currentIndex >= PHRASES[currentLevel].length - 1;
  const nextBtn = document.getElementById("btn-next");
  nextBtn.innerHTML = isLast
    ? `Ver resultados <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    : `Siguiente frase <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  goTo("screen-feedback");
}

function animateNumber(id, from, to, duration) {
  const el    = document.getElementById(id);
  const start = performance.now();
  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

// ---- NEXT / RETRY ----
function retryPhrase() {
  goTo("screen-practice");
}

function nextPhrase() {
  if (currentIndex >= PHRASES[currentLevel].length - 1) {
    showComplete();
  } else {
    currentIndex++;
    loadPhrase();
    goTo("screen-practice");
  }
}

function showComplete() {
  const avg  = Math.round(totalScore / PHRASES[currentLevel].length);
  const info = LEVEL_INFO[currentLevel];

  document.getElementById("complete-subtitle").textContent = `Has terminado el ${info.label}`;
  document.getElementById("stat-score").textContent        = avg;
  document.getElementById("stat-phrases").textContent      = PHRASES[currentLevel].length;

  goTo("screen-complete");
}

function restartLevel() {
  currentIndex = 0;
  totalScore   = 0;
  loadPhrase();
  goTo("screen-practice");
}
