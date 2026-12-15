let selectedOperation = 'MULTIPLY';
let selectedRange = 12;
let currentA = 0;
let currentB = 0;
let correctAnswer = 0;
let currentExpression = '';
let options = [];
let isAnswering = false;

let score = 0;
let streak = 0;
let totalAttempts = 0;
let correctAttempts = 0;
let soundEnabled = true;
let answerHistory = [];

const OPERATIONS = [
    { id: 'ADD', label: 'Sum', symbol: '+' },
    { id: 'SUBTRACT', label: 'Subtract', symbol: '-' },
    { id: 'MULTIPLY', label: 'Multiply', symbol: '×' },
    { id: 'DIVIDE', label: 'Divide', symbol: '÷' }
];

const BUTTON_THEMES = [
    { bg: 'bg-sky-500 hover:bg-sky-400', border: 'border-sky-300', shadow: 'shadow-[0_7px_0_#0369A1]', text: 'text-slate-950' },
    { bg: 'bg-amber-400 hover:bg-amber-300', border: 'border-amber-200', shadow: 'shadow-[0_7px_0_#B45309]', text: 'text-slate-950' },
    { bg: 'bg-fuchsia-500 hover:bg-fuchsia-400', border: 'border-fuchsia-300', shadow: 'shadow-[0_7px_0_#86198F]', text: 'text-white' },
    { bg: 'bg-cyan-400 hover:bg-cyan-300', border: 'border-cyan-200', shadow: 'shadow-[0_7px_0_#0E7490]', text: 'text-slate-950' }
];

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playTone(type) {
    if (!soundEnabled) return;
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (type === 'correct') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.setValueAtTime(659.25, now + 0.08);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
        } else {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.setValueAtTime(165, now + 0.12);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    } catch (e) {}
}

const operationSelectorEl = document.getElementById('operation-selector');
const rangeSelectorEl = document.getElementById('range-selector');
const feedbackBannerEl = document.getElementById('feedback-banner');
const questionCardEl = document.getElementById('question-card');
const questionTextEl = document.getElementById('question-text');
const answersGridEl = document.getElementById('answers-grid');
const scoreDisplayEl = document.getElementById('score-display');
const streakDisplayEl = document.getElementById('streak-display');
const accuracyDisplayEl = document.getElementById('accuracy-display');
const historyListEl = document.getElementById('history-list');
const btnSound = document.getElementById('btn-sound');
const btnSkip = document.getElementById('btn-skip');
const btnReset = document.getElementById('btn-reset');
const btnClearHistory = document.getElementById('btn-clear-history');

function renderOperationSelector() {
    operationSelectorEl.innerHTML = '';
    OPERATIONS.forEach(operation => {
        const active = operation.id === selectedOperation;
        const btn = document.createElement('button');
        btn.className = `operation-pill py-2.5 rounded-xl font-black text-sm sm:text-base border-2 ${
            active
                ? 'bg-indigo-600 border-indigo-300 text-white shadow-[0_3px_0_#3730A3]'
                : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
        }`;
        btn.innerHTML = `<span class="block text-xl leading-none">${operation.symbol}</span><span class="text-[10px]">${operation.label}</span>`;
        btn.addEventListener('click', () => {
            selectedOperation = operation.id;
            renderOperationSelector();
            generateQuestion();
        });
        operationSelectorEl.appendChild(btn);
    });
}

function renderRangeSelector() {
    rangeSelectorEl.innerHTML = '';
    [5, 10, 12, 20, 50, 100].forEach(range => {
        const active = range === selectedRange;
        const btn = document.createElement('button');
        btn.textContent = `1-${range}`;
        btn.className = `range-pill px-3 py-1.5 rounded-xl font-black text-xs sm:text-sm border-2 ${
            active
                ? 'bg-indigo-600 border-indigo-300 text-white shadow-[0_3px_0_#3730A3]'
                : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
        }`;
        btn.addEventListener('click', () => {
            selectedRange = range;
            renderRangeSelector();
            generateQuestion();
        });
        rangeSelectorEl.appendChild(btn);
    });
}

function generateQuestion() {
    isAnswering = false;
    resetFeedbackBanner();

    if (selectedOperation === 'DIVIDE') {
        currentB = Math.floor(Math.random() * selectedRange) + 1;
        const quotient = Math.floor(Math.random() * selectedRange) + 1;
        currentA = currentB * quotient;
        correctAnswer = quotient;
    } else {
        currentA = Math.floor(Math.random() * (selectedRange + 1));
        currentB = Math.floor(Math.random() * (selectedRange + 1));
        if (selectedOperation === 'SUBTRACT' && currentB > currentA) {
            [currentA, currentB] = [currentB, currentA];
        }
        if (selectedOperation === 'ADD') correctAnswer = currentA + currentB;
        if (selectedOperation === 'SUBTRACT') correctAnswer = currentA - currentB;
        if (selectedOperation === 'MULTIPLY') correctAnswer = currentA * currentB;
    }

    const operation = OPERATIONS.find(item => item.id === selectedOperation);
    currentExpression = `${currentA} ${operation.symbol} ${currentB}`;
    questionTextEl.textContent = `${currentExpression} = ?`;

    const optionSet = new Set([correctAnswer]);
    while (optionSet.size < 4) {
        let wrong;
        const delta = Math.floor(Math.random() * 11) - 5;
        const randomOffset = Math.max(1, Math.abs(correctAnswer)) * (Math.random() > 0.5 ? 1 : -1);
        const type = Math.floor(Math.random() * 3);
        if (type === 0) {
            wrong = correctAnswer + delta;
        } else if (type === 1) {
            wrong = correctAnswer + randomOffset;
        } else {
            wrong = Math.floor(Math.random() * (selectedRange * 4 + 1));
        }

        if (wrong >= 0 && wrong !== correctAnswer) {
            optionSet.add(wrong);
        }
    }

    options = Array.from(optionSet).sort(() => Math.random() - 0.5);
    renderAnswerButtons();
}

function renderAnswerButtons() {
    answersGridEl.innerHTML = '';
    options.forEach((opt, index) => {
        const theme = BUTTON_THEMES[index % BUTTON_THEMES.length];
        const btn = document.createElement('button');
        btn.dataset.value = opt;
        btn.className = `btn-strong ${theme.bg} ${theme.border} ${theme.shadow} ${theme.text} font-black text-3xl sm:text-4xl py-5 sm:py-6 rounded-2xl border-2 flex items-center justify-center relative`;
        btn.innerHTML = `<span class="absolute top-2 left-3 text-xs font-extrabold opacity-60">${index + 1}</span><span>${opt}</span>`;
        btn.addEventListener('click', () => handleAnswer(opt, btn));
        answersGridEl.appendChild(btn);
    });
}

function handleAnswer(selectedValue, clickedBtn) {
    if (isAnswering) return;
    isAnswering = true;
    totalAttempts++;

    const allButtons = answersGridEl.querySelectorAll('button');
    allButtons.forEach(button => button.disabled = true);
    const isCorrect = selectedValue === correctAnswer;

    if (isCorrect) {
        correctAttempts++;
        streak++;
        score += 10 + (streak > 1 ? (streak - 1) * 2 : 0);
        playTone('correct');
        clickedBtn.className = 'btn-strong bg-emerald-500 border-emerald-200 shadow-[0_7px_0_#047857] text-slate-950 font-black text-3xl sm:text-4xl py-5 sm:py-6 rounded-2xl border-2 flex items-center justify-center animate-success';
        showFeedback(`✓ CORRECT! ${currentExpression} = ${correctAnswer}`, 'correct');
        questionCardEl.classList.add('animate-success');
        setTimeout(() => questionCardEl.classList.remove('animate-success'), 400);
    } else {
        streak = 0;
        playTone('wrong');
        clickedBtn.className = 'btn-strong bg-rose-600 border-rose-300 shadow-[0_7px_0_#9F1239] text-white font-black text-3xl sm:text-4xl py-5 sm:py-6 rounded-2xl border-2 flex items-center justify-center animate-shake';
        allButtons.forEach(button => {
            if (Number(button.dataset.value) === correctAnswer) {
                button.className = 'btn-strong bg-emerald-500 border-emerald-200 shadow-[0_7px_0_#047857] text-slate-950 font-black text-3xl sm:text-4xl py-5 sm:py-6 rounded-2xl border-2 flex items-center justify-center ring-4 ring-emerald-300/60';
            }
        });
        showFeedback(`✕ WRONG! ${currentExpression} = ${correctAnswer}`, 'wrong');
    }

    addHistory(isCorrect, selectedValue);
    updateStatsUI();
    setTimeout(generateQuestion, 1300);
}

function addHistory(isCorrect, selectedValue) {
    answerHistory.unshift({
        isCorrect,
        expression: currentExpression,
        selectedValue,
        correctAnswer
    });
    if (answerHistory.length > 20) answerHistory.pop();
    renderHistory();
}

function renderHistory() {
    historyListEl.innerHTML = '';
    if (answerHistory.length === 0) {
        historyListEl.innerHTML = '<p class="text-sm text-slate-500 text-center py-4">No answers yet.</p>';
        return;
    }

    answerHistory.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = `history-item ${item.isCorrect ? 'correct' : 'wrong'}`;
        row.innerHTML = `
            <div class="text-xl text-center">${item.isCorrect ? '✓' : '✕'}</div>
            <div class="font-black text-white">${item.expression} = ${item.correctAnswer}</div>
            <div class="history-details text-right text-xs">
                <span class="block ${item.isCorrect ? 'text-emerald-300' : 'text-rose-300'} font-bold">${item.isCorrect ? 'CORRECT' : 'WRONG'}</span>
                ${item.isCorrect ? '' : `<span class="text-slate-300">Your answer: ${item.selectedValue}</span>`}
            </div>
        `;
        historyListEl.appendChild(row);
    });
}

function showFeedback(message, type) {
    feedbackBannerEl.textContent = message;
    feedbackBannerEl.className = type === 'correct'
        ? 'w-full min-h-[60px] rounded-2xl flex items-center justify-center px-4 py-3 font-black text-base sm:text-xl tracking-wide transition-all duration-200 border-2 border-emerald-300 bg-emerald-600 text-white shadow-xl text-center'
        : 'w-full min-h-[60px] rounded-2xl flex items-center justify-center px-4 py-3 font-black text-base sm:text-xl tracking-wide transition-all duration-200 border-2 border-rose-300 bg-rose-600 text-white shadow-xl text-center';
}

function resetFeedbackBanner() {
    feedbackBannerEl.textContent = 'Choose the correct answer below!';
    feedbackBannerEl.className = 'w-full min-h-[60px] rounded-2xl flex items-center justify-center px-4 py-3 font-black text-base sm:text-xl tracking-wide transition-all duration-200 border-2 border-slate-700 bg-slate-800/80 text-slate-300 shadow-lg text-center';
}

function updateStatsUI() {
    scoreDisplayEl.textContent = score;
    streakDisplayEl.textContent = `${streak} 🔥`;
    const acc = totalAttempts === 0 ? 100 : Math.round((correctAttempts / totalAttempts) * 100);
    accuracyDisplayEl.textContent = `Accuracy: ${acc}%`;
}

btnSound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    btnSound.textContent = soundEnabled ? '🔊' : '🔇';
});

btnSkip.addEventListener('click', () => {
    if (!isAnswering) {
        streak = 0;
        updateStatsUI();
        generateQuestion();
    }
});

btnReset.addEventListener('click', () => {
    score = 0;
    streak = 0;
    totalAttempts = 0;
    correctAttempts = 0;
    answerHistory = [];
    renderHistory();
    updateStatsUI();
    generateQuestion();
});

btnClearHistory.addEventListener('click', () => {
    answerHistory = [];
    renderHistory();
});

document.addEventListener('keydown', event => {
    if (isAnswering) return;
    if (['1', '2', '3', '4'].includes(event.key)) {
        const index = Number(event.key) - 1;
        const buttons = answersGridEl.querySelectorAll('button');
        if (buttons[index]) {
            handleAnswer(Number(buttons[index].dataset.value), buttons[index]);
        }
    }
});

window.onload = () => {
    renderOperationSelector();
    renderRangeSelector();
    renderHistory();
    generateQuestion();
};
