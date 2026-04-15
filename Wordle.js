let word = [];
let index = 0;
let result = "";
let guessHistory = new Set();
let gameActive = true;
let keyValue=''
let WORD_LIST = [];
let targetWord = "";
async function targetList() {
    console.log('Inside Access');
    const api = `https://words.trex-sandwich.com/?length=6`;

    try {
        const res = await fetch(api);
        const data = await res.json();
        console.log(data);

        if (data.length === 0 || !data) {
            return [];
        } else {
            WORD_LIST = [...WORD_LIST, ...data.map(word => word.toUpperCase())];
        }
    } catch (err) {
        console.error("Error validating word:", err);
        return [];
    }
}

async function init() {
    await targetList();
    console.log(WORD_LIST);
}

init();


function getEl(selector) {
    return document.querySelector(selector);
}
function getAll(selector) {
    return document.querySelectorAll(selector);
}

function initGame() {
    const restored = loadValues();

    if (!restored) {
        // No saved game → create new target
        targetWord = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
        saveValues();
    }

    restoreHistoryUI();
    console.log("Target word:", targetWord);
}


window.addEventListener("load", initGame);

function saveValues() {
    const keyboardState = {};
    getAll(".key").forEach(k => {
        if (k.style.backgroundColor) {
            keyboardState[k.dataset.key] = k.style.backgroundColor;
        }
    });

    const state = {
        gameActive,
        word,
        index,
        targetWord,
        result,
        guesses: [...guessHistory],
        WORD_LIST,
        keyboardState
    };

    localStorage.setItem("variables", JSON.stringify(state));
}


function loadValues() {
    const saved = localStorage.getItem("variables");
    if (!saved) return false;

    const s = JSON.parse(saved);

    gameActive = s.gameActive ?? true;
    word = s.word ?? [];
    index = s.index ?? 0;
    targetWord = s.targetWord ?? "";
    result = s.result ?? "";
    guessHistory = new Set(s.guesses ?? []);
    WORD_LIST = s.WORD_LIST ?? [];

    // Restore keyboard colours
    if (s.keyboardState) {
        for (const key in s.keyboardState) {
            const el = getEl(`.key[data-key="${key}"]`);
            if (el) el.style.backgroundColor = s.keyboardState[key];
        }
    }

    return true;
}



function pressKey(value) {
    const key = getEl(`.key[data-key="${value}"]`);
    key.blur()
    if (key) {
        key.classList.add("active");
        setTimeout(() => key.classList.remove("active"), 150);
    }
}

function addLetterToSlot(letter, slotIndex) {
    const slot = getEl(`#ip${slotIndex}`);
    if (slot) {
        slot.style.paddingBottom = "0px";
        slot.textContent = letter;
    }
}

function clearSlot(slotIndex) {
    const slot = getEl(`#ip${slotIndex}`);
    if (slot) slot.textContent = "";
}

function resetFirstSlotPadding() {
    const firstSlot = getEl(`#ip1`);
    if (firstSlot) firstSlot.style.paddingBottom = "4dvh";
}

function shakeInvalid() {
    const frames = [
        { transform: "translateX(0)" },
        { transform: "translateX(-5px)" },
        { transform: "translateX(5px)" },
        { transform: "translateX(0)" }
    ];
    const inputEl = getEl(".input-container");
    if (inputEl) inputEl.animate(frames, { duration: 300, iterations: 1 });
}

function handleInput(keyValue) {
    console.log(gameActive);
    if (!gameActive) return;
    console.log('keyValue', keyValue);
    console.log(keyValue);
    if (/^[A-Z]$/.test(keyValue)) {
        if (word.length < 6) {
            index++;
            addLetterToSlot(keyValue, index);
            word.push(keyValue);
            saveValues()
        }
    } else if (keyValue === "Enter") {
        targetGuessFunction();
    } else if (keyValue === "Backspace") {
        if (index > 0) {
            clearSlot(index);
            word.pop();
            index--;
            saveValues()
            if (index === 0) resetFirstSlotPadding();
        }
    } else if (keyValue === "NewGame") {
        if (confirm("Start a new game?")) resetGame();
    } else{
        console.log("No Entry")
    }

    getEl("#disable-option").disabled = !(word.length === 6);
    saveValues();
}

function targetGuessFunction() {
    if (word.length !== 6) return;


    const currentWord = word.join("").toUpperCase();
    const api = `https://words.trex-sandwich.com/${currentWord}`;
    console.log(api)

    fetch(api)
        .then(res => res.json())
        .then(data => {
            if (!data.valid) {
                shakeInvalid();
                return;
            }

            word = [];
            index = 0;
            result = "";
            getAll("#ip1, #ip2, #ip3, #ip4, #ip5, #ip6").forEach(slot => (slot.textContent = ""));
            getEl("#disable-option").disabled = true;
            resetFirstSlotPadding();

            if (!guessHistory.has(currentWord) && guessHistory.size < 6) {
                console.log("No Guess History")
                console.log(currentWord)
                console.log(guessHistory.size)
                guessHistory.add(currentWord);
                renderGuess(currentWord);
                saveValues();
            }
        })
        .catch(err => console.error("Error validating word:", err));
}

function renderGuess(guess) {
    const container = getEl(".guess-container");
    container.style.border = "solid 1px #FFAA33";

    const currentLetters = guess.split("");
    const targetLetters = targetWord.split("");

    const targetCount = {}; // Count occurrences in target
    targetLetters.forEach(letter => targetCount[letter] = (targetCount[letter] || 0) + 1);

    const guessCount = {};  // Count occurrences in guess
    currentLetters.forEach(letter => guessCount[letter] = (guessCount[letter] || 0) + 1);

    currentLetters.forEach((letter, guessIndex) => {
        const div = document.createElement("div");
        div.style.height = "4dvh";
        div.style.paddingBottom = "0";
        div.textContent = letter;

        // 1. GREEN: Exact position match FIRST
        if (letter === targetLetters[guessIndex]) {
            div.style.backgroundColor = "green";
        }
        // 2. YELLOW: Exists but wrong position (only if not already green)
        else if (targetCount[letter] > 0) {
            div.style.backgroundColor = "#FFAA33";
            targetCount[letter]--;  // Mark as used
        }
        // 3. GRAY: No more available
        else {
            div.style.backgroundColor = "lightgray";
        }

        container.appendChild(div);

        // Update keyboard (unchanged)
        const key = getEl(`.key[data-key="${letter}"]`);
        if (key) {
            const color = div.style.backgroundColor;
            if (color === "green") {
                key.style.backgroundColor = "green";
            } else if (color === "#FFAA33" && key.style.backgroundColor !== "green") {
                key.style.backgroundColor = "#FFAA33";
            } else if (color === "lightgray" && !key.style.backgroundColor) {
                key.style.backgroundColor = "lightgray";
            }
        }
    });


    // Win condition
    if (guess === targetWord) {
        alert(`Congratulations! You guessed it: ${targetWord}`);
        setTimeout(() => resetGame(), 2000);
        return;
    }

    // Loss condition
    if (guessHistory.size === 6) {
        alert(`Game Over! The word was: ${targetWord}`);
        setTimeout(() => resetGame(), 2000);
    }
}


function restoreHistoryUI() {
    // 1) Rebuild previous guesses
    const container = getEl(".guess-container");
    if (container) {
        container.innerHTML = "";
        container.style.border = "none";
    }

    if (guessHistory.size > 0 && container) {
        container.style.border = "solid 1px #FFAA33";
        for (const g of guessHistory) {
            renderGuess(g);
        }
    }

    // 2) Clear current input row
    getAll("#ip1, #ip2, #ip3, #ip4, #ip5, #ip6")
        .forEach(slot => (slot.textContent = ""));

    // 3) Restore current word into ip slots
    if (!word || word.length === 0) {
        resetFirstSlotPadding();
        return;
    }

    for (const [i, letter] of word.entries()) {
        addLetterToSlot(letter, i + 1);
    }
}

function resetGame() {
    word = [];
    result = "";
    index = 0;
    guessHistory.clear();
    gameActive = false;

    getAll("#ip1, #ip2, #ip3, #ip4, #ip5, #ip6").forEach(slot => (slot.textContent = ""));
    getEl("#disable-option").disabled = true;

    const container = getEl(".guess-container");
    container.innerHTML = "";
    container.style.border = "none";

    getAll(".key").forEach(key => {
        key.style.backgroundColor = "";
    });

    localStorage.removeItem("variables");

    if (WORD_LIST.length > 0) {
        targetWord = WORD_LIST[Math.floor(Math.random() * WORD_LIST.length)];
    }

    saveValues();
    resetFirstSlotPadding();
    console.log("Game reset. New target:", targetWord);
    gameActive = true;
    keyValue = '';
}


document.addEventListener("keydown", e => {
    if (!gameActive) {
        e.preventDefault();
        return;
    }
    const k = e.key;


    if (/^[a-z]$/i.test(k)) {
        const upper = k.toUpperCase();
        pressKey(upper);
        handleInput(upper);
    } else if (["Enter", "Backspace", "Escape"].includes(k)) {
        const map = { Enter: "Enter", Backspace: "Backspace", Escape: "NewGame" };
        pressKey(map[k]);
        handleInput(map[k]);
    }
});

document.addEventListener("click", e => {

    const key = e.target.closest(".key");
    if (!key) return;
    key.blur();
    pressKey(key.dataset.key);
    handleInput(key.dataset.key);
});
