<template>
  <v-app>
    <v-main class="page-shell">
      <v-container class="page-container py-6" max-width="1200">
        <v-row justify="center">
          <v-col cols="12">
            <v-card elevation="8" class="page-card pa-4 pa-md-6">
              <v-card-title class="responsive-header d-flex align-center justify-space-between flex-wrap">
                <div>
                  <div class="text-h5 text-md-h4 font-weight-bold mb-1">Deine Runde</div>
                  <div class="text-body-2 text-medium-emphasis">
                    {{ interactionHint }}
                  </div>
                </div>
                <v-chip v-if="state.question" color="primary" variant="tonal" class="font-weight-medium">
                  Aufgabe: {{ state.question }}
                </v-chip>
              </v-card-title>

              <v-card-text>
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
                    <v-alert
                      v-if="isMobile"
                      type="info"
                      variant="tonal"
                      class="mb-4"
                    >
                      <span v-if="selectedLetter">
                        <strong>{{ selectedLetter.char }}</strong> ist ausgewählt. Jetzt Slot oder Pool antippen.
                      </span>
                      <span v-else>
                        Buchstaben antippen, dann den Ziel-Slot antippen. Tipp auf den Pool legt den Buchstaben zurück.
                      </span>
                    </v-alert>

                    <div class="text-subtitle-1 font-weight-medium mb-2">Buchstabenpool</div>
                    <v-sheet
                      elevation="3"
                      class="board-surface pa-3 mb-4 rounded-xl"
                      color="surface"
                      data-drop-pool="true"
                      @dragover.prevent
                      @drop.prevent="onPoolDrop"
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
                          :draggable="!isMobile"
                          @dragstart="onDragStart($event, letter.id)"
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

                    <div class="text-subtitle-1 font-weight-medium mb-2">Lege dein Wort</div>
                    <v-sheet elevation="3" class="board-surface pa-3 rounded-xl" color="surface">
                      <div class="slot-board">
                        <div
                          v-for="(letter, idx) in slotItems"
                          :key="'slot-'+idx"
                          class="slot-column"
                        >
                          <div
                            class="slot"
                            :class="{'highlight': state.dragOver === idx}"
                            :data-drop-slot="idx"
                            @dragover.prevent="state.dragOver = idx"
                            @dragleave="state.dragOver = null"
                            @drop.prevent="onSlotDrop($event, idx)"
                            @click="handleSlotTap(idx)"
                          >
                            <template v-if="letter">
                              <div
                                class="letter"
                                :class="[
                                  letter.v ? 'vowels' : 'consonants',
                                  { selected: state.selectedLetterId === letter.id },
                                ]"
                                :draggable="!isMobile"
                                @dragstart="onDragStart($event, letter.id)"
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
                            class="letter-action"
                            density="comfortable"
                            size="small"
                            variant="text"
                            color="primary"
                            :disabled="!letter"
                            prepend-icon="mdi-rotate-3d"
                            @click="letter && rotateLetter(letter.id)"
                          >
                            drehen
                          </v-btn>
                          <v-btn
                            class="letter-action"
                            density="comfortable"
                            size="x-small"
                            variant="tonal"
                            color="secondary"
                            v-if="letter"
                            @click="returnToPool(letter.id)"
                          >
                            zurück
                          </v-btn>
                        </div>
                      </div>
                    </v-sheet>

                    <v-divider class="my-6"></v-divider>
                    <div class="responsive-actions d-flex align-center justify-space-between flex-wrap ga-3">
                      <div class="text-body-1 text-medium-emphasis">
                        Fertig? Dann Antwort festhalten und warten bis alle fertig sind.
                      </div>
                      <div class="d-flex flex-wrap ga-2">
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
                    </div>
                  </template>
                </template>
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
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

const selectedLetter = computed(
  () => state.letters.find((letter) => letter.id === state.selectedLetterId) || null
);

const interactionHint = computed(() =>
  isMobile.value
    ? "Auf dem Handy Buchstaben antippen, dann Ziel-Slot antippen und bei Bedarf drehen."
    : "Ziehe die Buchstaben in die Slots und drehe sie bei Bedarf."
);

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

const onDragStart = (event, letterId) => {
  event.dataTransfer?.setData("text/plain", letterId);
  event.dataTransfer?.setDragImage(event.target, 20, 20);
};

const onSlotDrop = (event, index) => {
  const id = event.dataTransfer?.getData("text/plain");
  state.dragOver = null;
  if (id) moveLetterToSlot(id, index);
};

const onPoolDrop = (event) => {
  const id = event.dataTransfer?.getData("text/plain");
  state.dragOver = null;
  if (id) returnToPool(id);
};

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
