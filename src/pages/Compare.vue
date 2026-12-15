<template>
  <v-app>
    <v-main class="page-shell">
      <v-container class="page-container py-8" max-width="1100">
        <v-row justify="center">
          <v-col cols="12">
            <v-card elevation="8" class="page-card pa-5">
              <div class="responsive-header d-flex align-center justify-space-between flex-wrap mb-4">
                <div>
                  <div class="text-h5 font-weight-bold">Wem gehört diese Antwort?</div>
                  <div class="text-body-2 text-medium-emphasis">
                    Ordne jedem Mitspieler eine deiner übrigen Fragen zu.
                  </div>
                </div>
                <v-chip color="primary" variant="tonal" class="font-weight-medium">
                  {{ progressLabel }}
                </v-chip>
              </div>

              <v-alert v-if="error" type="error" class="mb-4">
                {{ error }}
              </v-alert>

              <template v-if="loading">
                <div class="d-flex justify-center py-8">
                  <v-progress-circular indeterminate color="primary" size="72"></v-progress-circular>
                </div>
              </template>

              <template v-else-if="compareData">
                <v-card class="mb-5" variant="tonal" color="primary" rounded="xl">
                  <v-card-text>
                    <div class="d-flex align-center justify-space-between flex-wrap mb-2">
                      <div class="text-h6 font-weight-bold">
                        {{ compareData.name }}
                      </div>
                      <div class="d-flex ga-2">
                        <v-btn icon variant="text" :disabled="currentIndex === 0" @click="goPrevious">
                          <v-icon icon="mdi-chevron-left"></v-icon>
                        </v-btn>
                        <v-btn icon variant="text" :disabled="currentIndex >= playerKeys.length - 1" @click="goNext">
                          <v-icon icon="mdi-chevron-right"></v-icon>
                        </v-btn>
                      </div>
                    </div>
                    <v-sheet color="white" class="pa-4 rounded-lg" elevation="2">
                      <div
                        v-if="compareData.currentAnswer"
                        class="answer-preview text-body-1"
                        v-html="compareData.currentAnswer"
                      ></div>
                      <div v-else class="text-medium-emphasis text-subtitle-2 text-center">
                        noch keine Antwort
                      </div>
                    </v-sheet>
                  </v-card-text>
                </v-card>

                <div class="text-subtitle-1 font-weight-medium mb-3">Deine offenen Fragen</div>
                <v-row dense>
                  <v-col
                    v-for="(usage, question) in compareData.questions"
                    :key="question"
                    cols="12"
                    md="6"
                  >
                    <v-btn
                      block
                      class="text-wrap"
                      min-height="64"
                      :color="questionStyle(question).color"
                      :variant="questionStyle(question).variant"
                      @click="submitCompare(question)"
                    >
                      {{ question }}
                    </v-btn>
                  </v-col>
                </v-row>

                <v-slide-y-transition>
                  <v-alert v-if="finished" type="success" class="mt-5" variant="tonal">
                    Du hast alle Mitspieler zugeordnet.
                  </v-alert>
                </v-slide-y-transition>

                <div class="responsive-actions d-flex justify-end mt-4">
                  <v-btn
                    color="primary"
                    prepend-icon="mdi-check-circle"
                    :disabled="!finished"
                    @click="finishCompare"
                  >
                    Weiter zur Auswertung
                  </v-btn>
                </div>
              </template>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

const gameId = ref(null);
const playerId = ref(null);
const players = ref({});
const currentIndex = ref(0);
const compareData = ref(null);
const finished = ref(false);
const loading = ref(true);
const error = ref("");
const route = useRoute();
const router = useRouter();

const playerKeys = computed(() => Object.keys(players.value));
const totalPlayers = computed(() => playerKeys.value.length);
const progressLabel = computed(
  () => `${Math.min(currentIndex.value + 1, totalPlayers.value)} / ${totalPlayers.value || 1}`
);

const persistFromStorage = () => {
  const raw = localStorage.getItem("krazy");
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error("Konnte lokalen Spielstand nicht lesen", e);
    return {};
  }
};

const hydrate = () => {
  const ls = persistFromStorage();
  if (route.query.gameId && route.query.playerId) {
    gameId.value = route.query.gameId;
    playerId.value = route.query.playerId;
  } else {
    gameId.value = ls.gameId ?? null;
    playerId.value = ls.playerId ?? null;
  }

  if (!gameId.value || !playerId.value) {
    router.push({ name: "home" });
    return;
  }
};

const fetchPlayers = async () => {
  loading.value = true;
  try {
    const response = await fetch(`/app/getPlayers/${gameId.value}/${playerId.value}`);
    if (!response.ok) {
      router.push({ name: "home" });
      return;
    }
    players.value = await response.json();
    if (currentIndex.value >= playerKeys.value.length) {
      currentIndex.value = 0;
    }
    await fetchCompare();
  } catch (e) {
    error.value = "Konnte Spieler nicht laden.";
    console.error(e);
  }
};

const fetchCompare = async () => {
  if (playerKeys.value.length === 0) {
    loading.value = false;
    return;
  }
  try {
    const response = await fetch(
      `/app/compare/${gameId.value}/${playerId.value}/${currentIndex.value}`
    );
    if (!response.ok) {
      router.push({ name: "home" });
      return;
    }
    const data = await response.json();
    compareData.value = data;
    finished.value = data.finished;
  } catch (e) {
    error.value = "Konnte Vergleichsdaten nicht laden.";
    console.error(e);
  } finally {
    loading.value = false;
  }
};

const submitCompare = async (question) => {
  if (!compareData.value) return;
  try {
    await fetch(
      `/app/submitCompare/${gameId.value}/${playerId.value}/${compareData.value.id}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      }
    );
    await fetchPlayers();
  } catch (e) {
    console.error("submitCompare failed", e);
  }
};

const finishCompare = async () => {
  try {
    await fetch(`/app/finishCompare/${gameId.value}/${playerId.value}`, {
      method: "POST",
    });
    router.push({
      name: "show",
      query: { gameId: gameId.value, playerId: playerId.value },
    });
  } catch (e) {
    console.error("finishCompare failed", e);
  }
};

const goPrevious = () => {
  currentIndex.value = Math.max(0, currentIndex.value - 1);
  fetchCompare();
};
const goNext = () => {
  currentIndex.value = Math.min(playerKeys.value.length - 1, currentIndex.value + 1);
  fetchCompare();
};

const questionStyle = (question) => {
  if (!compareData.value) return { color: "primary", variant: "outlined" };
  const usage = compareData.value.questions[question];
  if (usage === false) return { color: "primary", variant: "tonal" };
  if (usage === compareData.value.id) return { color: "success", variant: "flat" };
  return { color: "grey", variant: "tonal" };
};

onMounted(() => {
  hydrate();
  fetchPlayers();
});
</script>
