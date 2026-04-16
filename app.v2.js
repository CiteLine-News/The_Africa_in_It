const {
  projectTitle,
  deepCutCount,
  randomMixCount,
  coreSet,
  storySet,
  chapters,
  questions
} = window.AFRICA_IN_IT_DATA;

const STORAGE_KEY = "africa-in-it-game-state-v2";
const TIMER_OPTIONS = [
  { id: "off", label: "Untimed", value: null },
  { id: "45", label: "45s", value: 45 },
  { id: "60", label: "60s", value: 60 },
  { id: "90", label: "90s", value: 90 }
];

const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));
const questionById = new Map(questions.map((question) => [question.id, question]));
const timerOptionById = new Map(TIMER_OPTIONS.map((option) => [option.id, option]));

const state = {
  view: "browse",
  browseTab: "play",
  quiz: null,
  phase: "prep",
  questionIndex: 0,
  score: 0,
  streak: 0,
  maxStreak: 0,
  correctCount: 0,
  missCount: 0,
  feedback: null,
  answerLedger: {},
  timerRemaining: 0,
  timerHandle: null,
  selectedPlayerCount: 1,
  selectedTimerOption: "off",
  players: [],
  activePlayerIndex: 0,
  bestScores: {
    core: 0,
    story: 0,
    deep: 0,
    random: 0,
    chapter: {}
  },
  lastSession: null
};

const ui = {
  heroStage: document.getElementById("heroStage"),
  browseTabs: document.getElementById("browseTabs"),
  playerPicker: document.getElementById("playerPicker"),
  timingPicker: document.getElementById("timingPicker"),
  chapterCount: document.getElementById("chapterCount"),
  questionCount: document.getElementById("questionCount"),
  bestCoreScore: document.getElementById("bestCoreScore"),
  startCoreButton: document.getElementById("startCoreButton"),
  startRandomButton: document.getElementById("startRandomButton"),
  startStoryButton: document.getElementById("startStoryButton"),
  startDeepCutButton: document.getElementById("startDeepCutButton"),
  chapterStage: document.getElementById("chapterStage"),
  chapterGrid: document.getElementById("chapterGrid"),
  libraryStage: document.getElementById("libraryStage"),
  libraryGrid: document.getElementById("libraryGrid"),
  archiveStage: document.getElementById("archiveStage"),
  gameStage: document.getElementById("gameStage"),
  resultsStage: document.getElementById("resultsStage"),
  activeModeChip: document.getElementById("activeModeChip"),
  scoreValue: document.getElementById("scoreValue"),
  streakValue: document.getElementById("streakValue"),
  turnValue: document.getElementById("turnValue"),
  playerStrip: document.getElementById("playerStrip"),
  questionEyebrow: document.getElementById("questionEyebrow"),
  questionCounter: document.getElementById("questionCounter"),
  questionAnchor: document.getElementById("questionAnchor"),
  timerShell: document.getElementById("timerShell"),
  timerTrack: document.getElementById("timerTrack"),
  timerFill: document.getElementById("timerFill"),
  timerValue: document.getElementById("timerValue"),
  prepCard: document.getElementById("prepCard"),
  prepTitle: document.getElementById("prepTitle"),
  prepText: document.getElementById("prepText"),
  prepRound: document.getElementById("prepRound"),
  prepChapter: document.getElementById("prepChapter"),
  prepDifficulty: document.getElementById("prepDifficulty"),
  prepTiming: document.getElementById("prepTiming"),
  revealQuestionButton: document.getElementById("revealQuestionButton"),
  questionLayout: document.getElementById("questionLayout"),
  questionTitle: document.getElementById("questionTitle"),
  choiceGrid: document.getElementById("choiceGrid"),
  feedbackCard: document.getElementById("feedbackCard"),
  feedbackBadge: document.getElementById("feedbackBadge"),
  feedbackScore: document.getElementById("feedbackScore"),
  feedbackTitle: document.getElementById("feedbackTitle"),
  feedbackText: document.getElementById("feedbackText"),
  feedbackAnchor: document.getElementById("feedbackAnchor"),
  nextQuestionButton: document.getElementById("nextQuestionButton"),
  contextChapterTitle: document.getElementById("contextChapterTitle"),
  contextChapterSummary: document.getElementById("contextChapterSummary"),
  contextListenFor: document.getElementById("contextListenFor"),
  contextDifficulty: document.getElementById("contextDifficulty"),
  correctCount: document.getElementById("correctCount"),
  missCount: document.getElementById("missCount"),
  modeBestValue: document.getElementById("modeBestValue"),
  resultsTitle: document.getElementById("resultsTitle"),
  resultsSummary: document.getElementById("resultsSummary"),
  replayModeButton: document.getElementById("replayModeButton"),
  backToChaptersButton: document.getElementById("backToChaptersButton"),
  finalScoreValue: document.getElementById("finalScoreValue"),
  accuracyValue: document.getElementById("accuracyValue"),
  resultsCorrect: document.getElementById("resultsCorrect"),
  resultsStreak: document.getElementById("resultsStreak"),
  resultsBest: document.getElementById("resultsBest"),
  playerResultsPanel: document.getElementById("playerResultsPanel"),
  playerResults: document.getElementById("playerResults"),
  chapterBreakdown: document.getElementById("chapterBreakdown")
};

function init() {
  document.title = projectTitle;
  hydrateState();
  bindEvents();
  renderPlayerPicker();
  renderTimingPicker();
  updateHeroStats();
  renderChapterGrid();
  renderLibraryGrid();
  renderView();
  hydrateFromUrl();
}

function hydrateState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const scoreState = saved.bestScores && typeof saved.bestScores === "object" ? saved.bestScores : saved;

    if (typeof scoreState.core === "number") {
      state.bestScores.core = scoreState.core;
    }
    if (typeof scoreState.story === "number") {
      state.bestScores.story = scoreState.story;
    }
    if (typeof scoreState.deep === "number") {
      state.bestScores.deep = scoreState.deep;
    }
    if (typeof scoreState.random === "number") {
      state.bestScores.random = scoreState.random;
    }
    if (scoreState.chapter && typeof scoreState.chapter === "object") {
      state.bestScores.chapter = scoreState.chapter;
    }
  } catch {
    // Ignore storage failures and keep defaults.
  }
}

function persistState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        bestScores: state.bestScores
      })
    );
  } catch {
    // Ignore storage failures and keep the experience moving.
  }
}

function bindEvents() {
  ui.startCoreButton.addEventListener("click", () => startQuiz("core"));
  ui.startRandomButton.addEventListener("click", () => startQuiz("random"));
  ui.startStoryButton.addEventListener("click", () => startQuiz("story"));
  ui.startDeepCutButton.addEventListener("click", () => startQuiz("deep"));

  ui.playerPicker.addEventListener("click", (event) => {
    const button = event.target.closest("[data-player-count]");
    if (!button) {
      return;
    }

    setSelectedPlayerCount(Number.parseInt(button.dataset.playerCount || "1", 10));
  });

  ui.timingPicker.addEventListener("click", (event) => {
    const button = event.target.closest("[data-timer-option]");
    if (!button) {
      return;
    }

    setSelectedTimerOption(button.dataset.timerOption || "off");
  });

  ui.browseTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-browse-tab]");
    if (!button) {
      return;
    }

    setBrowseTab(button.dataset.browseTab || "play");
  });

  ui.chapterGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-play-chapter]");
    if (!button) {
      return;
    }

    startQuiz("chapter", button.dataset.playChapter || "");
  });

  ui.choiceGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-choice-index]");
    if (!button || state.feedback || state.phase !== "question") {
      return;
    }

    answerQuestion(Number.parseInt(button.dataset.choiceIndex || "-1", 10));
  });

  ui.revealQuestionButton.addEventListener("click", revealQuestion);
  ui.nextQuestionButton.addEventListener("click", nextQuestion);
  ui.replayModeButton.addEventListener("click", replayLastMode);
  ui.backToChaptersButton.addEventListener("click", returnToBrowse);

  document.addEventListener("keydown", handleKeydown);
}

function hydrateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("mode");
  const chapterId = params.get("chapter") || "";
  const playerCount = Number.parseInt(params.get("players") || "", 10);
  const timerParam = params.get("timer");
  const tab = params.get("tab");

  if (Number.isFinite(playerCount) && playerCount >= 1 && playerCount <= 4) {
    setSelectedPlayerCount(playerCount);
  }

  if (tab === "library") {
    setBrowseTab("library");
  }

  if (timerParam) {
    setSelectedTimerOption(normalizeTimerOptionId(timerParam));
  }

  if (mode === "core" || mode === "story" || mode === "deep" || mode === "random") {
    startQuiz(mode);
    return;
  }

  if (mode === "chapter" && chapterById.has(chapterId)) {
    startQuiz("chapter", chapterId);
  }
}

function handleKeydown(event) {
  if (!state.quiz || state.view !== "game") {
    return;
  }

  if (state.phase === "prep") {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      revealQuestion();
    }
    return;
  }

  if (!state.feedback) {
    const keyMap = {
      1: 0,
      2: 1,
      3: 2,
      4: 3
    };

    if (keyMap[event.key] !== undefined) {
      event.preventDefault();
      answerQuestion(keyMap[event.key]);
    }
    return;
  }

  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    nextQuestion();
  }
}

function setBrowseTab(tab) {
  state.browseTab = tab === "library" ? "library" : "play";
  renderView();
}

function renderBrowseTabs() {
  [...ui.browseTabs.querySelectorAll("[data-browse-tab]")].forEach((button) => {
    button.classList.toggle("is-active", button.dataset.browseTab === state.browseTab);
  });
}

function setSelectedPlayerCount(count) {
  state.selectedPlayerCount = clamp(Number.isFinite(count) ? count : 1, 1, 4);
  renderPlayerPicker();
}

function renderPlayerPicker() {
  [...ui.playerPicker.querySelectorAll("[data-player-count]")].forEach((button) => {
    button.classList.toggle(
      "is-active",
      Number.parseInt(button.dataset.playerCount || "1", 10) === state.selectedPlayerCount
    );
  });
}

function setSelectedTimerOption(optionId) {
  state.selectedTimerOption = normalizeTimerOptionId(optionId);
  renderTimingPicker();
}

function renderTimingPicker() {
  [...ui.timingPicker.querySelectorAll("[data-timer-option]")].forEach((button) => {
    button.classList.toggle("is-active", button.dataset.timerOption === state.selectedTimerOption);
  });
}

function normalizeTimerOptionId(optionId) {
  if (timerOptionById.has(optionId)) {
    return optionId;
  }

  if (optionId === "0") {
    return "off";
  }

  return timerOptionById.has(String(optionId)) ? String(optionId) : "off";
}

function getSelectedTimeLimit() {
  return timerOptionById.get(state.selectedTimerOption)?.value ?? null;
}

function getTimerLabel(timeLimit) {
  const option = TIMER_OPTIONS.find((entry) => entry.value === timeLimit);
  return option ? option.label : "Untimed";
}

function buildPlayers(count) {
  if (count === 1) {
    return [
      {
        id: 1,
        name: "Solo",
        score: 0,
        correctCount: 0,
        missCount: 0
      }
    ];
  }

  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `Player ${index + 1}`,
    score: 0,
    correctCount: 0,
    missCount: 0
  }));
}

function updateHeroStats() {
  ui.chapterCount.textContent = chapters.length;
  ui.questionCount.textContent = questions.length;
  ui.bestCoreScore.textContent = formatNumber(state.bestScores.core);
}

function renderChapterGrid() {
  ui.chapterGrid.innerHTML = chapters
    .map((chapter) => {
      const count = questions.filter((question) => question.chapterId === chapter.id).length;
      const chapterBest = state.bestScores.chapter[chapter.id] || 0;

      return `
        <article
          class="chapter-card"
          style="--chapter-accent:${chapter.accent}; --chapter-glow:${chapter.glow};"
        >
          <div class="chapter-top">
            <span class="chapter-label">${chapter.label}</span>
            <span class="chapter-badge">${chapter.badge}</span>
          </div>

          <div>
            <h3>${escapeHtml(chapter.title)}</h3>
            <p>${escapeHtml(chapter.summary)}</p>
          </div>

          <div class="chapter-listen">
            <strong>Listen for</strong>
            <p>${escapeHtml(chapter.listenFor)}</p>
          </div>

          <div class="chapter-footer">
            <div class="chapter-meta">
              ${count} questions | best ${formatNumber(chapterBest)}
            </div>
            <button
              class="chapter-action"
              type="button"
              data-play-chapter="${chapter.id}"
            >
              Play Chapter
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderLibraryGrid() {
  ui.libraryGrid.innerHTML = chapters
    .map(
      (chapter) => `
        <article class="library-card">
          <span class="chapter-label">${chapter.label}</span>
          <div>
            <h3>${escapeHtml(chapter.title)}</h3>
            <p>${escapeHtml(chapter.summary)}</p>
          </div>
          <div class="chapter-listen">
            <strong>Listen for</strong>
            <p>${escapeHtml(chapter.listenFor)}</p>
          </div>
          <div class="library-actions">
            <a class="button button-secondary" href="${encodeURI(chapter.file)}" target="_blank" rel="noopener">
              Open Full Chapter
            </a>
          </div>
        </article>
      `
    )
    .join("");
}

function renderView() {
  const showBrowse = state.view === "browse";
  const showGame = state.view === "game";
  const showResults = state.view === "results";
  const showPlayBrowse = showBrowse && state.browseTab === "play";
  const showLibrary = showBrowse && state.browseTab === "library";

  ui.heroStage.classList.toggle("is-hidden", !showBrowse);
  ui.browseTabs.classList.toggle("is-hidden", !showBrowse);
  ui.chapterStage.classList.toggle("is-hidden", !showPlayBrowse);
  ui.archiveStage.classList.toggle("is-hidden", !showPlayBrowse);
  ui.libraryStage.classList.toggle("is-hidden", !showLibrary);
  ui.gameStage.classList.toggle("is-hidden", !showGame);
  ui.resultsStage.classList.toggle("is-hidden", !showResults);

  renderBrowseTabs();
}
function startQuiz(mode, chapterId = "", options = {}) {
  stopTimer();

  const playerCount = clamp(
    Number.isFinite(options.playerCount) ? options.playerCount : state.selectedPlayerCount,
    1,
    4
  );
  const timeLimit = normalizeTimeLimit(
    options.timeLimit !== undefined ? options.timeLimit : getSelectedTimeLimit()
  );
  const quiz = buildQuiz(mode, chapterId, timeLimit);

  if (!quiz.questions.length) {
    return;
  }

  state.quiz = quiz;
  state.phase = "prep";
  state.questionIndex = 0;
  state.score = 0;
  state.streak = 0;
  state.maxStreak = 0;
  state.correctCount = 0;
  state.missCount = 0;
  state.feedback = null;
  state.answerLedger = {};
  state.players = buildPlayers(playerCount);
  state.activePlayerIndex = 0;
  state.timerRemaining = timeLimit || 0;
  state.view = "game";
  state.browseTab = "play";

  setSelectedPlayerCount(playerCount);
  setSelectedTimerOption(getTimerOptionIdByValue(timeLimit));

  renderView();
  renderRound();
  ui.gameStage.scrollIntoView({ behavior: "smooth", block: "start" });
}

function buildQuiz(mode, chapterId, timeLimit) {
  let selectedQuestions = [];

  if (mode === "core") {
    selectedQuestions = coreSet.map((id) => questionById.get(id)).filter(Boolean);
  } else if (mode === "story") {
    selectedQuestions = storySet.map((id) => questionById.get(id)).filter(Boolean);
  } else if (mode === "deep") {
    selectedQuestions = shuffle(questions.filter((question) => question.difficulty >= 2)).slice(0, deepCutCount);
  } else if (mode === "random") {
    selectedQuestions = shuffle([...questions]).slice(0, randomMixCount);
  } else if (mode === "chapter") {
    selectedQuestions = sortQuestionsByDifficulty(
      questions.filter((question) => question.chapterId === chapterId)
    );
  }

  return {
    mode,
    chapterId,
    label: getModeLabel(mode, chapterId),
    timeLimit,
    timeLabel: getTimerLabel(timeLimit),
    questions: selectedQuestions.map(prepareQuestion)
  };
}

function sortQuestionsByDifficulty(list) {
  return [...list].sort((left, right) => {
    if (left.difficulty !== right.difficulty) {
      return left.difficulty - right.difficulty;
    }

    const leftChapter = chapterById.get(left.chapterId);
    const rightChapter = chapterById.get(right.chapterId);
    const leftOrder = leftChapter ? leftChapter.order : 999;
    const rightOrder = rightChapter ? rightChapter.order : 999;

    if (leftOrder !== rightOrder) {
      return leftOrder - rightOrder;
    }

    return left.prompt.localeCompare(right.prompt);
  });
}

function prepareQuestion(question) {
  const shuffledChoices = shuffle(
    question.choices.map((choice) => ({
      value: choice,
      isCorrect: choice === question.answer
    }))
  );

  return {
    ...question,
    shuffledChoices
  };
}

function renderRound() {
  if (!state.quiz) {
    return;
  }

  renderHud();
  renderPlayerStrip();

  if (state.phase === "prep") {
    renderPrepState();
    return;
  }

  renderQuestionState();

  if (state.feedback) {
    renderAnswerState();
  }
}

function renderHud() {
  const question = getCurrentQuestion();
  const chapter = chapterById.get(question.chapterId);
  const activePlayer = getActivePlayer();

  ui.activeModeChip.textContent = state.quiz.label;
  ui.scoreValue.textContent = formatNumber(state.score);
  ui.streakValue.textContent = state.streak;
  ui.turnValue.textContent = activePlayer.name;
  ui.questionEyebrow.textContent = `${chapter.label} | ${chapter.title}`;
  ui.questionCounter.textContent = `${state.questionIndex + 1} / ${state.quiz.questions.length}`;
  ui.questionAnchor.textContent = state.phase === "prep" ? "On deck" : question.anchor;
  ui.contextChapterTitle.textContent = chapter.longTitle;
  ui.contextChapterSummary.textContent = chapter.summary;
  ui.contextListenFor.textContent = chapter.listenFor;
  ui.contextDifficulty.textContent = `${getDifficultyLabel(question.difficulty)} question | ${state.quiz.timeLabel}`;
  ui.correctCount.textContent = state.correctCount;
  ui.missCount.textContent = state.missCount;
  ui.modeBestValue.textContent = formatNumber(getCurrentModeBest());
}

function renderPlayerStrip() {
  const leadScore = Math.max(...state.players.map((player) => player.score), 0);

  ui.playerStrip.innerHTML = state.players
    .map((player, index) => {
      const activeClass = index === state.activePlayerIndex ? " is-active" : "";
      const leaderClass = player.score === leadScore && leadScore > 0 ? " is-leading" : "";

      return `
        <article class="player-score-card${activeClass}${leaderClass}">
          <span>${escapeHtml(player.name)}</span>
          <strong>${formatNumber(player.score)}</strong>
          <small>${player.correctCount} right | ${player.missCount} misses</small>
        </article>
      `;
    })
    .join("");
}

function renderPrepState() {
  const question = getCurrentQuestion();
  const chapter = chapterById.get(question.chapterId);
  const activePlayer = getActivePlayer();

  ui.prepCard.classList.remove("is-hidden");
  ui.questionLayout.classList.add("is-hidden");
  ui.feedbackCard.classList.add("is-hidden");
  ui.feedbackCard.hidden = true;

  ui.prepTitle.textContent =
    state.players.length > 1 ? `${activePlayer.name}, you're up.` : `Round ${state.questionIndex + 1} is on deck.`;
  ui.prepText.textContent =
    state.players.length > 1
      ? `Pass the screen to ${activePlayer.name} and reveal the next question only when they are ready.`
      : "Take a breath and reveal the next question when you are ready.";
  ui.prepRound.textContent = `Round ${state.questionIndex + 1} of ${state.quiz.questions.length}`;
  ui.prepChapter.textContent = `${chapter.label} | ${chapter.title}`;
  ui.prepDifficulty.textContent = getDifficultyLabel(question.difficulty);
  ui.prepTiming.textContent = state.quiz.timeLabel;

  renderIdleTimer();
}

function revealQuestion() {
  if (!state.quiz || state.phase !== "prep") {
    return;
  }

  state.phase = "question";
  state.feedback = null;
  renderRound();

  if (isTimedQuiz()) {
    startTimer();
  } else {
    renderUntimedTimer();
  }
}

function renderQuestionState() {
  const question = getCurrentQuestion();

  ui.prepCard.classList.add("is-hidden");
  ui.questionLayout.classList.remove("is-hidden");
  ui.questionAnchor.textContent = question.anchor;
  ui.questionTitle.textContent = question.prompt;

  ui.choiceGrid.innerHTML = question.shuffledChoices
    .map(
      (choice, index) => `
        <button
          class="choice-button"
          type="button"
          data-choice-index="${index}"
          data-keycap="${index + 1}"
        >
          <span>${escapeHtml(choice.value)}</span>
        </button>
      `
    )
    .join("");

  ui.feedbackCard.classList.add("is-hidden");
  ui.feedbackCard.hidden = true;

  if (!state.feedback) {
    if (isTimedQuiz()) {
      renderTimer();
    } else {
      renderUntimedTimer();
    }
  }
}

function startTimer() {
  if (!isTimedQuiz()) {
    renderUntimedTimer();
    return;
  }

  stopTimer();
  state.timerRemaining = state.quiz.timeLimit;
  renderTimer();

  state.timerHandle = window.setInterval(() => {
    state.timerRemaining = Math.max(0, state.timerRemaining - 0.1);
    renderTimer();

    if (state.timerRemaining <= 0) {
      answerQuestion(-1, true);
    }
  }, 100);
}

function stopTimer() {
  if (state.timerHandle) {
    window.clearInterval(state.timerHandle);
    state.timerHandle = null;
  }
}

function renderIdleTimer() {
  ui.timerShell.classList.toggle("is-untimed", !isTimedQuiz());
  ui.timerFill.style.transform = "scaleX(1)";
  ui.timerValue.textContent = isTimedQuiz() ? "Ready" : "Untimed";
}

function renderUntimedTimer() {
  ui.timerShell.classList.add("is-untimed");
  ui.timerFill.style.transform = "scaleX(1)";
  ui.timerValue.textContent = "Untimed";
}

function renderTimer() {
  if (!isTimedQuiz()) {
    renderUntimedTimer();
    return;
  }

  ui.timerShell.classList.remove("is-untimed");
  const ratio = clamp(state.timerRemaining / state.quiz.timeLimit, 0, 1);
  ui.timerFill.style.transform = `scaleX(${ratio})`;
  ui.timerValue.textContent = `${Math.ceil(state.timerRemaining)}s`;
}
function answerQuestion(choiceIndex, timedOut = false) {
  if (!state.quiz || state.phase !== "question" || state.feedback) {
    return;
  }

  stopTimer();

  const question = getCurrentQuestion();
  const correctIndex = question.shuffledChoices.findIndex((choice) => choice.isCorrect);
  const chosenChoice = question.shuffledChoices[choiceIndex] || null;
  const correct = Boolean(chosenChoice && chosenChoice.isCorrect);
  const activePlayer = getActivePlayer();

  let scoreDelta = 0;
  if (correct) {
    state.streak += 1;
    state.maxStreak = Math.max(state.maxStreak, state.streak);
    state.correctCount += 1;
    activePlayer.correctCount += 1;

    const timeBonus = isTimedQuiz()
      ? Math.round((clamp(state.timerRemaining, 0, state.quiz.timeLimit) / state.quiz.timeLimit) * 50)
      : 0;

    scoreDelta = 100 + Math.max(0, state.streak - 1) * 25 + timeBonus;
    state.score += scoreDelta;
    activePlayer.score += scoreDelta;
  } else {
    state.maxStreak = Math.max(state.maxStreak, state.streak);
    state.streak = 0;
    state.missCount += 1;
    activePlayer.missCount += 1;
  }

  state.answerLedger[question.id] = correct;
  state.feedback = {
    correct,
    timedOut,
    scoreDelta,
    correctIndex,
    choiceIndex
  };

  renderRound();
}

function renderAnswerState() {
  const question = getCurrentQuestion();
  const feedback = state.feedback;
  const activePlayer = getActivePlayer();
  const correctChoice = question.shuffledChoices[feedback.correctIndex];

  [...ui.choiceGrid.querySelectorAll(".choice-button")].forEach((button, index) => {
    button.classList.add("is-disabled");

    if (index === feedback.correctIndex) {
      button.classList.add("is-correct");
    } else if (index === feedback.choiceIndex && feedback.choiceIndex !== feedback.correctIndex) {
      button.classList.add("is-wrong");
    }
  });

  if (feedback.correct) {
    ui.feedbackBadge.textContent = "Correct";
    ui.feedbackTitle.textContent =
      state.players.length > 1 ? `${activePlayer.name} locked it in.` : "You locked it in.";
    ui.feedbackScore.textContent = `+${formatNumber(feedback.scoreDelta)} points`;
    ui.feedbackText.textContent = question.explanation;
  } else {
    ui.feedbackBadge.textContent = feedback.timedOut ? "Time" : "Not Quite";
    ui.feedbackTitle.textContent = feedback.timedOut
      ? `Time ran out. The right answer was ${correctChoice.value}.`
      : `The right answer was ${correctChoice.value}.`;
    ui.feedbackScore.textContent = "+0 points";
    ui.feedbackText.textContent = question.explanation;
  }

  ui.feedbackAnchor.textContent = question.anchor;
  ui.feedbackCard.classList.remove("is-hidden");
  ui.feedbackCard.hidden = false;

  const isLast = state.questionIndex === state.quiz.questions.length - 1;
  ui.nextQuestionButton.textContent = isLast ? "See Results" : "Next Question";
}

function nextQuestion() {
  if (!state.feedback) {
    return;
  }

  const isLast = state.questionIndex === state.quiz.questions.length - 1;
  if (isLast) {
    finishQuiz();
    return;
  }

  state.questionIndex += 1;
  state.feedback = null;
  state.phase = "prep";

  if (state.players.length > 1) {
    state.activePlayerIndex = (state.activePlayerIndex + 1) % state.players.length;
  }

  renderRound();
}

function finishQuiz() {
  stopTimer();

  const modeBest = getCurrentModeBest();
  if (state.score > modeBest) {
    if (state.quiz.mode === "chapter") {
      state.bestScores.chapter[state.quiz.chapterId] = state.score;
    } else {
      state.bestScores[state.quiz.mode] = state.score;
    }
    persistState();
  }

  state.lastSession = {
    mode: state.quiz.mode,
    chapterId: state.quiz.chapterId,
    label: state.quiz.label,
    timeLimit: state.quiz.timeLimit,
    timeLabel: state.quiz.timeLabel,
    score: state.score,
    correctCount: state.correctCount,
    missCount: state.missCount,
    total: state.quiz.questions.length,
    maxStreak: state.maxStreak,
    questions: state.quiz.questions,
    answerLedger: { ...state.answerLedger },
    players: state.players.map((player) => ({ ...player })),
    playerCount: state.players.length
  };

  updateHeroStats();
  renderChapterGrid();
  renderResults();

  state.view = "results";
  renderView();
  ui.resultsStage.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderResults() {
  const session = state.lastSession;
  const accuracy = session.total ? session.correctCount / session.total : 0;
  const best = getStoredBestForSession(session);
  const breakdown = buildChapterBreakdown(session.questions, session.answerLedger);
  const strongest = breakdown
    .slice()
    .sort((left, right) => right.correctRatio - left.correctRatio || left.order - right.order)[0];

  ui.finalScoreValue.textContent = formatNumber(session.score);
  ui.accuracyValue.textContent = `${Math.round(accuracy * 100)}% accuracy`;
  ui.resultsCorrect.textContent = session.correctCount;
  ui.resultsStreak.textContent = session.maxStreak;
  ui.resultsBest.textContent = formatNumber(best);

  if (session.playerCount > 1) {
    const winners = getWinningPlayers(session.players);
    const winnerNames = formatNameList(winners.map((player) => player.name));
    const topScore = winners[0]?.score || 0;

    ui.resultsTitle.textContent = winners.length > 1 ? "Shared Win" : `${winnerNames} Wins`;
    ui.resultsSummary.textContent = strongest
      ? `${winnerNames} ${winners.length > 1 ? "finished tied" : "finished on top"} with ${formatNumber(topScore)} points. Session accuracy landed at ${Math.round(accuracy * 100)}%, with the strongest chapter in ${strongest.label}.`
      : `${winnerNames} ${winners.length > 1 ? "finished tied" : "finished on top"} with ${formatNumber(topScore)} points. Session accuracy landed at ${Math.round(accuracy * 100)}%.`;

    ui.playerResultsPanel.classList.remove("is-hidden");
    renderPlayerResults(session.players);
  } else {
    ui.resultsTitle.textContent = getResultsTitle(accuracy);
    ui.resultsSummary.textContent = strongest
      ? `You landed ${session.correctCount} of ${session.total} with a best streak of ${session.maxStreak}. Strongest chapter: ${strongest.label}.`
      : `You landed ${session.correctCount} of ${session.total} with a best streak of ${session.maxStreak}.`;
    ui.playerResultsPanel.classList.add("is-hidden");
    ui.playerResults.innerHTML = "";
  }

  ui.chapterBreakdown.innerHTML = breakdown
    .map((item) => {
      const percentage = Math.round(item.correctRatio * 100);

      return `
        <div class="breakdown-row" style="--chapter-accent:${item.accent};">
          <div class="breakdown-copy">
            <strong>${escapeHtml(item.label)}</strong>
            <span>${item.correct} of ${item.total} correct</span>
            <div class="breakdown-track">
              <div class="breakdown-fill" style="width:${percentage}%"></div>
            </div>
          </div>
          <div class="breakdown-score">${percentage}%</div>
        </div>
      `;
    })
    .join("");
}

function renderPlayerResults(players) {
  const winners = new Set(getWinningPlayers(players).map((player) => player.name));
  const sortedPlayers = [...players].sort((left, right) => {
    if (left.score !== right.score) {
      return right.score - left.score;
    }
    if (left.correctCount !== right.correctCount) {
      return right.correctCount - left.correctCount;
    }
    return left.name.localeCompare(right.name);
  });

  ui.playerResults.innerHTML = sortedPlayers
    .map(
      (player) => `
        <div class="player-result-row${winners.has(player.name) ? " is-winner" : ""}">
          <div class="player-result-copy">
            <strong>${escapeHtml(player.name)}</strong>
            <span>${player.correctCount} right | ${player.missCount} misses</span>
          </div>
          <div class="player-result-score">${formatNumber(player.score)}</div>
        </div>
      `
    )
    .join("");
}

function buildChapterBreakdown(quizQuestions, answerLedger) {
  const bucket = new Map();

  quizQuestions.forEach((question) => {
    const chapter = chapterById.get(question.chapterId);
    if (!bucket.has(question.chapterId)) {
      bucket.set(question.chapterId, {
        id: question.chapterId,
        order: chapter.order,
        label: chapter.title,
        accent: chapter.accent,
        total: 0,
        correct: 0
      });
    }

    const row = bucket.get(question.chapterId);
    row.total += 1;

    if (answerLedger[question.id]) {
      row.correct += 1;
    }
  });

  return [...bucket.values()]
    .map((item) => ({
      ...item,
      correctRatio: item.total ? item.correct / item.total : 0
    }))
    .sort((left, right) => left.order - right.order);
}

function replayLastMode() {
  if (!state.lastSession) {
    returnToBrowse();
    return;
  }

  startQuiz(state.lastSession.mode, state.lastSession.chapterId || "", {
    playerCount: state.lastSession.playerCount,
    timeLimit: state.lastSession.timeLimit
  });
}

function returnToBrowse() {
  stopTimer();
  state.view = "browse";
  state.quiz = null;
  state.feedback = null;
  state.phase = "prep";
  state.browseTab = "play";
  renderView();
  ui.heroStage.scrollIntoView({ behavior: "smooth", block: "start" });
}
function getCurrentQuestion() {
  return state.quiz.questions[state.questionIndex];
}

function getActivePlayer() {
  return state.players[state.activePlayerIndex] || {
    name: "Solo",
    score: 0,
    correctCount: 0,
    missCount: 0
  };
}

function getModeLabel(mode, chapterId) {
  if (mode === "core") {
    return "Core Game";
  }
  if (mode === "story") {
    return "Story Set";
  }
  if (mode === "deep") {
    return "Deep Cut";
  }
  if (mode === "random") {
    return "Random Mix";
  }

  const chapter = chapterById.get(chapterId);
  return chapter ? `${chapter.label} Spotlight` : "Chapter Spotlight";
}

function getCurrentModeBest() {
  if (!state.quiz) {
    return 0;
  }

  if (state.quiz.mode === "chapter") {
    return state.bestScores.chapter[state.quiz.chapterId] || 0;
  }

  return state.bestScores[state.quiz.mode] || 0;
}

function getStoredBestForSession(session) {
  if (session.mode === "chapter") {
    return state.bestScores.chapter[session.chapterId] || 0;
  }

  return state.bestScores[session.mode] || 0;
}

function getResultsTitle(accuracy) {
  if (accuracy >= 0.9) {
    return "Groove Archivist";
  }
  if (accuracy >= 0.75) {
    return "Rhythm Cartographer";
  }
  if (accuracy >= 0.6) {
    return "Call-and-Response Scholar";
  }
  return "Root System Explorer";
}

function getDifficultyLabel(difficulty) {
  if (difficulty >= 3) {
    return "Hard";
  }
  if (difficulty === 2) {
    return "Medium";
  }
  return "Easy";
}

function getWinningPlayers(players) {
  const topScore = Math.max(...players.map((player) => player.score), 0);
  return players.filter((player) => player.score === topScore);
}

function formatNameList(names) {
  if (names.length <= 1) {
    return names[0] || "";
  }
  if (names.length === 2) {
    return `${names[0]} and ${names[1]}`;
  }
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

function isTimedQuiz() {
  return Boolean(state.quiz && Number.isFinite(state.quiz.timeLimit) && state.quiz.timeLimit > 0);
}

function normalizeTimeLimit(value) {
  if (value === null || value === undefined || value === "off" || value === 0) {
    return null;
  }

  const parsed = Number.parseInt(String(value), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function getTimerOptionIdByValue(value) {
  const match = TIMER_OPTIONS.find((option) => option.value === value);
  return match ? match.id : "off";
}

function formatNumber(value) {
  return Math.round(value).toLocaleString("en-US");
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function shuffle(list) {
  const next = [...list];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[randomIndex]] = [next[randomIndex], next[index]];
  }
  return next;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

init();
