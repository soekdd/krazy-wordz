<template>
  <v-app>
    <v-main class="page-shell">
      <v-container class="page-container py-8" max-width="1200">
        <v-row justify="center">
          <v-col cols="12">
            <v-card elevation="8" class="page-card pa-5">
              <div class="responsive-header d-flex align-center justify-space-between flex-wrap mb-4">
                <div>
                  <div class="text-h5 font-weight-bold">Auswertung</div>
                  <div class="text-body-2 text-medium-emphasis">
                    Punkte für passende Zuordnungen.
                  </div>
                </div>
                <v-chip color="primary" variant="tonal">
                  {{ progress.numFinished }} / {{ progress.numPlayers }} bereit
                </v-chip>
              </div>

              <v-alert v-if="error" type="error" class="mb-4">
                {{ error }}
              </v-alert>

              <template v-if="loading">
                <div class="d-flex justify-center py-10">
                  <v-progress-circular indeterminate color="primary" size="72"></v-progress-circular>
                </div>
              </template>

              <template v-else>
                <template v-if="!ready || !showBlock">
                  <div class="d-flex justify-center py-8">
                    <v-progress-circular
                      :model-value="progress.numPlayers ? (progress.numFinished / progress.numPlayers) * 100 : 0"
                      size="88"
                      width="10"
                      color="primary"
                      :indeterminate="progress.numPlayers === 0"
                    >
                      <div class="text-subtitle-1">
                        {{ progress.numFinished }} / {{ progress.numPlayers }}
                      </div>
                    </v-progress-circular>
                  </div>
                </template>

                <template v-else-if="showBlock && !showBlock.finished">
                  <v-card class="mb-6" variant="tonal" color="primary" rounded="xl">
                    <v-card-text>
                      <div class="text-h6 font-weight-bold mb-2">
                        {{ showBlock.player.name }} ({{ showBlock.points[showBlock.player.id] }})
                      </div>
                      <v-sheet color="white" class="pa-4 rounded-lg mb-4" elevation="2">
                        <div class="answer-preview" v-html="showBlock.player.currentAnswer"></div>
                      </v-sheet>
                      <div class="text-subtitle-1 font-weight-medium mb-3">Zuordnungen</div>
                      <v-row dense>
                        <v-col
                          v-for="(card, id) in showBlock.cards"
                          :key="id"
                          cols="12"
                          md="4"
                          v-if="card.name !== showBlock.player.name"
                        >
                          <v-card
                            class="pa-3"
                            :color="card.points > 0 ? 'success' : 'surface'"
                            :variant="card.points > 0 ? 'flat' : 'outlined'"
                            rounded="lg"
                          >
                            <div class="text-subtitle-2 font-weight-bold">
                              {{ card.name }} ({{ showBlock.points[id] ?? 0 }})
                            </div>
                            <div class="text-body-2 mt-2" v-if="card.question">
                              {{ card.question }}
                            </div>
                            <div class="text-medium-emphasis text-body-2 mt-2" v-else>
                              Keine Auswahl
                            </div>
                          </v-card>
                        </v-col>
                      </v-row>
                    </v-card-text>
                  </v-card>
                </template>

                <template v-else-if="showBlock && showBlock.finished">
                  <div class="text-h6 font-weight-bold mb-3">Runde vorbei</div>
                  <div class="text-body-2 text-medium-emphasis mb-4">
                    Neue Punkte für diese Runde:
                  </div>
                  <v-row dense>
                    <v-col
                      v-for="(card, id) in showBlock.cards"
                      :key="id"
                      cols="12"
                      sm="6"
                      md="4"
                    >
                      <v-card class="pa-4" rounded="xl" elevation="2">
                        <div class="text-subtitle-1 font-weight-bold">
                          {{ card.name }}
                        </div>
                        <div class="text-h4 font-weight-bold mt-2">
                          {{ showBlock.points[id] ?? 0 }}
                        </div>
                      </v-card>
                    </v-col>
                  </v-row>
                  <div class="responsive-actions d-flex justify-end mt-6">
                    <v-btn
                      color="primary"
                      size="large"
                      prepend-icon="mdi-arrow-right-bold-circle"
                      @click="nextRound"
                    >
                      Nächste Runde
                    </v-btn>
                  </div>
                </template>
              </template>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

const progress = ref({ numFinished: 0, numPlayers: 0 });
const showBlock = ref(null);
const ready = ref(false);
const loading = ref(true);
const error = ref("");
const gameId = ref(null);
const playerId = ref(null);
let pollHandle = null;
const route = useRoute();
const router = useRouter();

const done = computed(() => Boolean(showBlock.value?.finished));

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

const fetchState = async () => {
  if (!gameId.value) return;
  try {
    const response = await fetch(`/app/getShow/${gameId.value}`);
    if (!response.ok) {
      router.push({ name: "home" });
      return;
    }
    const data = await response.json();
    progress.value = data;
    ready.value = Boolean(data.ready);
    if (data.ready && data.show) {
      showBlock.value = data.show;
      loading.value = false;
      if (!done.value) {
        pollHandle = setTimeout(fetchState, 700);
      }
      return;
    }
  } catch (e) {
    error.value = "Konnte Auswertung nicht laden.";
    console.error(e);
  }
  loading.value = false;
  pollHandle = setTimeout(fetchState, 700);
};

const nextRound = async () => {
  try {
    await fetch(`/app/nextRound/${gameId.value}/${playerId.value}`, {
      method: "POST",
    });
    router.push({
      name: "next",
      query: { gameId: gameId.value, playerId: playerId.value },
    });
  } catch (e) {
    console.error("nextRound failed", e);
  }
};

onMounted(() => {
  hydrate();
  fetchState();
});

onBeforeUnmount(() => {
  if (pollHandle) clearTimeout(pollHandle);
});
</script>
