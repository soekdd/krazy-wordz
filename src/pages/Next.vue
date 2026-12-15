<template>
  <v-app>
    <v-main class="page-shell">
      <v-container class="page-container py-10" max-width="800">
        <v-row justify="center">
          <v-col cols="12">
            <v-card elevation="8" class="page-card pa-6 text-center">
              <div class="text-h5 font-weight-bold mb-2">Nächste Runde startet gleich</div>
              <div class="text-body-2 text-medium-emphasis mb-6">
                Warte bis alle bereit sind.
              </div>

              <v-alert v-if="error" type="error" class="mb-4">
                {{ error }}
              </v-alert>

              <div class="d-flex justify-center mb-6">
                <v-progress-circular
                  :indeterminate="!ready && progress.numPlayers === 0"
                  :model-value="ready ? 100 : (progress.numPlayers ? (progress.numFinished / progress.numPlayers) * 100 : 0)"
                  size="88"
                  width="10"
                  color="primary"
                >
                  <div class="text-subtitle-1">
                    {{ progress.numFinished }} / {{ progress.numPlayers }}
                  </div>
                </v-progress-circular>
              </div>

              <v-slide-y-transition>
                <v-btn
                  v-if="ready"
                  color="primary"
                  size="large"
                  prepend-icon="mdi-play"
                  @click="continueGame"
                >
                  Los geht's
                </v-btn>
              </v-slide-y-transition>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

const gameId = ref(null);
const playerId = ref(null);
const progress = ref({ numFinished: 0, numPlayers: 0 });
const ready = ref(false);
const error = ref("");
let pollHandle = null;
const route = useRoute();
const router = useRouter();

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
  }
};

const continueGame = () => {
  router.push({
    name: "game",
    query: { gameId: gameId.value, playerId: playerId.value },
  });
};

const pollState = async () => {
  if (!gameId.value) return;
  try {
    const response = await fetch(`/app/getNextRound/${gameId.value}`);
    if (!response.ok) {
      router.push({ name: "home" });
      return;
    }
    const data = await response.json();
    progress.value = data;
    ready.value = Boolean(data.ready);
    if (!ready.value) {
      pollHandle = setTimeout(pollState, 700);
    } else {
      continueGame();
    }
  } catch (e) {
    error.value = "Konnte Status nicht laden.";
    console.error(e);
    pollHandle = setTimeout(pollState, 1000);
  }
};

onMounted(() => {
  hydrate();
  pollState();
});

onBeforeUnmount(() => {
  if (pollHandle) clearTimeout(pollHandle);
});
</script>
