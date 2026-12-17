<template>
  <v-app>
    <v-main class="game-page">
      <v-container class="game-container" max-width="900">
        <v-card elevation="8" class="page-card">
          <v-card-text class="game-content">
            <header class="task">
              <span>{{ state.question ? 'Deine Aufgabe' : 'Deine Runde' }}</span>
              <h1 v-if="state.question">{{ state.question }}</h1>
            </header>
            <v-alert v-if="state.error" type="error" class="mb-4">
              {{ state.error }}
            </v-alert>
            <template v-if="state.loading">
              <div class="d-flex justify-center py-10">
                <v-progress-circular indeterminate color="primary" size="64"></v-progress-circular>
              </div>
            </template>
            <template v-else>
              <template v-if="state.askingName">
                <v-alert type="info" variant="tonal" class="mb-4">
                  Bitte zuerst deinen Spielernamen eintragen.
                </v-alert>
                <v-row>
                  <v-col cols="12" md="6">
                    <v-text-field
                      v-model="playerNameInput"
                      label="Dein Name"
                      prepend-inner-icon="mdi-account"
                      variant="outlined"
                      density="comfortable"
                      @keyup.enter="saveName"
                    ></v-text-field>
                  </v-col>
                  <v-col cols="12" md="6" class="d-flex align-center">
                    <v-btn color="primary" size="large" prepend-icon="mdi-check-circle" @click="saveName">
                      Speichern & weiter
                    </v-btn>
                  </v-col>
                </v-row>
              </template>
              <template v-else>
                <div class="play-area"
                  @pointerdown="startDrag"
                  @pointermove="moveDrag"
                  @pointerup="endDrag"
                  @pointercancel="cancelDrag"
                  @lostpointercapture="cancelDrag"
                  @click.capture="guardClick"
                >
                  <div class="board-label">Buchstabenpool <small>Zum Legen ziehen oder antippen</small></div>
                  <v-sheet
                    elevation="0"
                    class="board-surface"
                    :class="{ highlight: state.dragOver === 'pool' }"
                    color="surface"
                    data-drop-pool="true"
                    @click="handlePoolSurfaceTap"
                  >
                    <div class="letter-pool" id="letterPool">
                      <div
                        v-for="letter in poolLetters"
                        :key="letter.id"
                        class="letter"
                        :class="[
                          letter.v ? 'vowels' : 'consonants',
                          { selected: state.selectedLetterId === letter.id },
                        ]"
                        :data-letter="letter.id"
                        @dblclick="moveToNextSlot(letter.id)"
                        @click.stop="handlePoolLetterClick(letter.id)"
                      >
                        <div
                          class="inner"
                          :class="['disorder_' + letter.disorder, 'rotated_' + letter.rotation]"
                        >
                          {{ letter.char }}
                        </div>
                      </div>
                    </div>
                  </v-sheet>
                  <div class="board-label">Dein Wort</div>
                  <v-sheet elevation="0" class="board-surface" color="surface">
                    <div class="slot-board">
                      <div
                        v-for="(letter, idx) in slotItems"
                        :key="'slot-'+idx"
                        class="slot-column"
                        :data-drop-slot="idx"
                      >
                        <div
                          class="slot"
                          :class="{'highlight': state.dragOver === idx}"
                          @click="handleSlotTap(idx)"
                        >
                          <template v-if="letter">
                            <div
                              class="letter"
                              :class="[
                                letter.v ? 'vowels' : 'consonants',
                                { selected: state.selectedLetterId === letter.id },
                              ]"
                              :data-letter="letter.id"
                              @dblclick="returnToPool(letter.id)"
                              @click.stop="handleSlotLetterTap(letter.id, idx)"
                            >
                              <div
                                class="inner"
                                :class="['disorder_' + letter.disorder, 'rotated_' + letter.rotation]"
                              >
                                {{ letter.char }}
                              </div>
                            </div>
                          </template>
                        </div>
                        <v-btn
                          v-if="letter"
                          icon="mdi-sync"
                          :aria-label="`Buchstabe ${letter.char} an Position ${idx + 1} drehen`"
                          density="comfortable"
                          variant="text"
                          color="primary"
                          @click="rotateLetter(letter.id)"
                        />
                      </div>
                    </div>
                  </v-sheet>
                </div>
                <Teleport to="body">
                  <div v-if="drag?.active" class="letter drag-preview"
                    :class="drag.letter.v ? 'vowels' : 'consonants'"
                    :style="{ left: drag.x + 'px', top: drag.y + 'px' }" aria-hidden="true">
                    <div class="inner" :class="'rotated_' + drag.letter.rotation">{{ drag.letter.char }}</div>
                  </div>
                </Teleport>
                <div class="d-flex justify-center ga-2 game-actions">
                  <v-btn
                    v-if="state.confirmReady"
                    variant="text"
                    color="secondary"
                    prepend-icon="mdi-undo"
                    @click="state.confirmReady = false"
                  >
                    Zurück
                  </v-btn>
                  <v-btn
                    color="primary"
                    prepend-icon="mdi-check-circle"
                    :variant="state.confirmReady ? 'flat' : 'elevated'"
                    @click="state.confirmReady ? finishRound() : state.confirmReady = true"
                  >
                    {{ state.confirmReady ? 'Antwort abgeben' : 'Fertig?' }}
                  </v-btn>
                </div>
              </template>
            </template>
          </v-card-text>
        </v-card>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useDisplay } from "vuetify";

const state = reactive({
  gameId: null,
  playerId: null,
  playerName: "",
  question: "",
  letters: [],
  slots: [],
  loading: true,
  askingName: false,
  confirmReady: false,
  dragOver: null,
  selectedLetterId: null,
  error: "",
});

const playerNameInput = ref("");
const route = useRoute();
const router = useRouter();
const display = useDisplay();
const isMobile = computed(() => display.smAndDown.value);

const poolLetters = computed(() => state.letters.filter((l) => l.location === "pool"));

const slotItems = computed(() => state.slots.map((id) => state.letters.find((l) => l.id === id) || null));

const readLocalStorage = () => {
  const raw = localStorage.getItem("krazy");
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error("Konnte lokalen Spielstand nicht lesen", e);
    return {};
  }
};

const persistLocalStorage = (name) => {
  const krazy = {
    gameId: state.gameId,
    playerId: state.playerId,
    playerName: name,
  };
  localStorage.setItem("krazy", JSON.stringify(krazy));
};

const resetBoard = (playerData) => {
  state.letters = (playerData.letters || []).map((l, index) => ({
    id: `letter-${index}`,
    char: l.char,
    v: l.v,
    c: l.c,
    rotation: 0,
    disorder: Math.floor(Math.random() * 5),
    location: "pool",
  }));
  state.slots = Array((playerData.letters || []).length + 2).fill(null);
  state.question = playerData.currentQuestion || "";
};

const renderLetterMarkup = (letter) => {
  const typeClass = letter.v ? "vowels" : "consonants";
  return `<div class="letter ${typeClass}">
      <div class="inner disorder_${letter.disorder} rotated_${letter.rotation}">${letter.char}</div>
    </div>`;
};

const renderAnswerHTML = () =>
  state.slots
    .map((id, index) => {
      const letter = state.letters.find((l) => l.id === id);
      const content = letter ? renderLetterMarkup(letter) : "";
      return `<div class="slot" id="slot-${index}" data-index="${index}">${content}</div>`;
    })
    .join("");

const submitAnswer = () => {
  if (!state.gameId || !state.playerId) return;
  const answer = renderAnswerHTML();
  fetch(`/app/submitAnswer/${state.gameId}/${state.playerId}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer }),
  }).catch((e) => console.error("submitAnswer failed", e));
};

const moveLetterToSlot = (letterId, slotIndex) => {
  const letter = state.letters.find((l) => l.id === letterId);
  if (!letter) return;
  const currentSlotIndex = state.slots.findIndex((id) => id === letterId);
  if (currentSlotIndex !== -1) {
    state.slots[currentSlotIndex] = null;
  }
  const displaced = state.slots[slotIndex];
  if (displaced) {
    const displacedLetter = state.letters.find((l) => l.id === displaced);
    if (displacedLetter) displacedLetter.location = "pool";
  }
  state.slots[slotIndex] = letterId;
  letter.location = `slot-${slotIndex}`;
  state.selectedLetterId = null;
  state.dragOver = null;
  submitAnswer();
};

const moveToNextSlot = (letterId) => {
  const emptyIndex = state.slots.findIndex((s) => s === null);
  const target = emptyIndex === -1 ? state.slots.length - 1 : emptyIndex;
  moveLetterToSlot(letterId, target);
};

const returnToPool = (letterId) => {
  const letter = state.letters.find((l) => l.id === letterId);
  if (!letter) return;
  const currentSlotIndex = state.slots.findIndex((id) => id === letterId);
  if (currentSlotIndex !== -1) {
    state.slots[currentSlotIndex] = null;
  }
  letter.location = "pool";
  state.selectedLetterId = null;
  state.dragOver = null;
  submitAnswer();
};

const rotateLetter = (letterId) => {
  const letter = state.letters.find((l) => l.id === letterId);
  if (!letter) return;
  letter.rotation = (letter.rotation + 1) % 4;
  submitAnswer();
};

const drag = ref(null);
let suppressClick = false;

function startDrag(event) {
  if (!event.isPrimary || event.button !== 0 || drag.value) return;
  suppressClick = false;
  const tile = event.target.closest("[data-letter]");
  if (!tile) return;
  const letter = state.letters.find(item => item.id === tile.dataset.letter);
  tile.setPointerCapture(event.pointerId);
  drag.value = { letter, pointer: event.pointerId, x: event.clientX, y: event.clientY, active: false };
}

function dropTarget(event) {
  const target = document.elementFromPoint(event.clientX, event.clientY);
  if (!target || !event.currentTarget.contains(target)) return null;
  if (target.closest("[data-drop-pool]")) return "pool";
  const slot = target.closest("[data-drop-slot]");
  return slot ? Number(slot.dataset.dropSlot) : null;
}

function moveDrag(event) {
  const current = drag.value;
  if (current?.pointer !== event.pointerId) return;
  if (!current.active && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 6) return;
  current.active = true;
  current.x = event.clientX;
  current.y = event.clientY;
  state.selectedLetterId = current.letter.id;
  state.dragOver = dropTarget(event);
}

function cancelDrag(event) {
  if (drag.value?.pointer !== event.pointerId) return;
  if (drag.value.active) state.selectedLetterId = null;
  state.dragOver = null;
  drag.value = null;
}

function endDrag(event) {
  const current = drag.value;
  if (current?.pointer !== event.pointerId) return;
  cancelDrag(event);
  if (!current.active) return;
  suppressClick = true;
  const target = dropTarget(event);
  if (target === "pool") returnToPool(current.letter.id);
  else if (target !== null) moveLetterToSlot(current.letter.id, target);
}

function guardClick(event) {
  if (suppressClick && event.detail) event.stopPropagation();
  suppressClick = false;
}

const toggleLetterSelection = (letterId) => {
  state.selectedLetterId = state.selectedLetterId === letterId ? null : letterId;
};

const handlePoolLetterClick = (letterId) => {
  if (isMobile.value) {
    toggleLetterSelection(letterId);
    return;
  }
  moveToNextSlot(letterId);
};

const handleSlotTap = (index) => {
  if (!isMobile.value || !state.selectedLetterId) return;
  const currentSlotIndex = state.slots.findIndex((id) => id === state.selectedLetterId);
  if (currentSlotIndex === index) {
    state.selectedLetterId = null;
    return;
  }
  moveLetterToSlot(state.selectedLetterId, index);
};

const handleSlotLetterTap = (letterId, index) => {
  if (!isMobile.value) return;
  if (state.selectedLetterId && state.selectedLetterId !== letterId) {
    moveLetterToSlot(state.selectedLetterId, index);
    return;
  }
  toggleLetterSelection(letterId);
};

const handlePoolSurfaceTap = () => {
  if (!isMobile.value || !state.selectedLetterId) return;
  const selected = state.letters.find((letter) => letter.id === state.selectedLetterId);
  if (!selected) return;
  if (selected.location === "pool") {
    state.selectedLetterId = null;
    return;
  }
  returnToPool(state.selectedLetterId);
};

const finishRound = async () => {
  try {
    await fetch(`/app/finishGame/${state.gameId}/${state.playerId}`, {
      method: "POST",
    });
    router.push({
      name: "wait",
      query: { gameId: state.gameId, playerId: state.playerId },
    });
  } catch (e) {
    console.error("finishRound failed", e);
  }
};

const fetchGame = async () => {
  state.loading = true;
  state.error = "";
  try {
    const response = await fetch(`/app/getGame/${state.gameId}/${state.playerId}`);
    if (!response.ok) {
      router.push({ name: "home" });
      return;
    }
    const playerData = await response.json();
    resetBoard(playerData);
    state.selectedLetterId = null;
    state.dragOver = null;
  } catch (e) {
    state.error = "Spiel konnte nicht geladen werden.";
    console.error(e);
  } finally {
    state.loading = false;
  }
};

const setNameOnServer = async (name) => {
  if (!state.gameId || !state.playerId) return;
  await fetch(`/app/setName/${state.gameId}/${state.playerId}/${encodeURIComponent(name)}`);
  persistLocalStorage(name);
};

const saveName = async () => {
  const name = playerNameInput.value.trim() || "Spieler";
  state.playerName = name;
  state.askingName = false;
  await setNameOnServer(name);
  await fetchGame();
};

const hydrateFromLocation = () => {
  const local = readLocalStorage();
  if (route.query.gameId && route.query.playerId) {
    state.gameId = route.query.gameId;
    state.playerId = route.query.playerId;
    if (local?.playerName) state.playerName = local.playerName;
  } else {
    state.gameId = local.gameId ?? null;
    state.playerId = local.playerId ?? null;
    state.playerName = local.playerName ?? "";
  }

  if (!state.gameId || !state.playerId) {
    router.push({ name: "home" });
    return;
  }

  playerNameInput.value = state.playerName;

  if (!state.playerName || state.playerName.split(" ")[0] === "Spieler") {
    state.askingName = true;
    state.loading = false;
  } else {
    setNameOnServer(state.playerName).then(fetchGame);
  }
};

onMounted(() => {
  hydrateFromLocation();
});
</script>

<style scoped>
.game-container { padding: clamp(8px, 2vmin, 20px); }
.game-content { padding: clamp(10px, 2vmin, 24px) !important; }
.task { text-align: center; padding: 8px; background: #edf2ff; border-radius: 14px; margin-bottom: 10px; }
.task span { color: #3554aa; font-weight: 700; }
.task h1 { font-size: clamp(17px, 3vmin, 24px); line-height: 1.2; overflow-wrap: anywhere; }
.board-label { display: flex; justify-content: space-between; align-items: center; font-weight: 700; margin: 8px 0 4px; }
.board-label small { font-weight: 400; color: #55637c; }
.board-surface { padding: 8px; border-radius: 14px; container-type: inline-size; }
.letter-pool, .slot-board {
  --tile: min(56px, calc((100cqw - 60px) / 11));
  display: flex;
  flex-wrap: wrap;
  justify-content: space-evenly;
  gap: 6px;
}
.letter-pool { min-height: var(--tile); align-content: center; }
.slot-column { display: flex; flex-direction: column; align-items: center; min-height: calc(var(--tile) + 36px); }
.slot-column .v-btn { width: min(36px, var(--tile)); height: 36px; }
.play-area .letter { margin: 0; touch-action: none; user-select: none; -webkit-touch-callout: none; }
.play-area .letter .inner, .play-area .slot { width: var(--tile); height: var(--tile); font-weight: 700; }
.play-area .inner { pointer-events: none; }
.drag-preview { position: fixed; z-index: 3000; pointer-events: none; transform: translate(-50%, -125%); margin: 0; }
.drag-preview .inner { font-weight: bold; box-shadow: 0 5px 16px #16357a55; }
.game-actions { margin-top: 14px; }
@container (width < 490px) {
  .letter-pool, .slot-board { --tile: min(54px, calc((100cqw - 26px) / 6)); gap: 5px; justify-content: center; }
  .letter-pool { min-height: calc(2 * var(--tile) + 5px); padding-inline: calc((100% - 5 * var(--tile) - 21px) / 2); }
  .slot-board { padding-inline: calc((100% - 6 * var(--tile) - 26px) / 2); }
}
@media (max-height: 500px) and (orientation: landscape) {
  .game-container { padding: 4px; }
  .game-content { padding: 6px 12px !important; }
  .task { padding: 4px; margin: 0; }
  .task span, .board-label small { display: none; }
  .board-label { margin: 2px 0; }
  .board-surface { padding: 4px; }
  .letter-pool, .slot-board { --tile: min(13dvh, calc((100cqw - 60px) / 11)); padding: 0; }
  .letter-pool { min-height: var(--tile); }
  .game-actions { margin-top: 4px; }
}
@media (max-width: 370px) {
  .board-label small { display: none; }
  .game-actions .v-btn { padding-inline: 8px; font-size: 12px; }
}
</style>
