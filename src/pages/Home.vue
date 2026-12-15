<template>
  <v-app>
    <v-main class="page-shell">
      <v-container class="page-container py-10" max-width="900">
        <v-row justify="center">
          <v-col cols="12">
            <v-sheet class="page-card pa-8 rounded-xl" color="surface" elevation="6">
              <div class="responsive-header d-flex align-center justify-space-between flex-wrap">
                <div>
                  <div class="text-h4 font-weight-bold mb-2">Krazy Wordz</div>
                  <div class="text-body-1 text-medium-emphasis">
                    Neues Spiel starten oder zurück in deine Runde springen.
                  </div>
                </div>
                <v-avatar size="56" color="primary" class="elevation-6">
                  <v-icon icon="mdi-alphabetical-variant"></v-icon>
                </v-avatar>
              </div>

              <v-divider class="my-6"></v-divider>

              <v-row dense>
                <v-col cols="12" md="6">
                  <v-btn
                    block
                    color="primary"
                    size="x-large"
                    class="mb-2"
                    prepend-icon="mdi-replay"
                    :disabled="!hasSavedGame"
                    @click="continueGame"
                  >
                    Spiel fortsetzen
                  </v-btn>
                  <div
                    class="text-caption text-medium-emphasis"
                    v-if="!hasSavedGame"
                  >
                    Kein gespeichertes Spiel gefunden.
                  </div>
                </v-col>
                <v-col cols="12" md="6">
                  <v-btn
                    block
                    color="secondary"
                    size="x-large"
                    variant="flat"
                    class="mb-2"
                    prepend-icon="mdi-plus-circle"
                    @click="newGame"
                  >
                    Neues Spiel starten
                  </v-btn>
                </v-col>
              </v-row>
            </v-sheet>
          </v-col>
        </v-row>
      </v-container>
    </v-main>
  </v-app>
</template>

<script setup>
import { computed } from "vue";
import { useRouter } from "vue-router";

const storedGame = () => {
  const raw = localStorage.getItem("krazy");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error("Konnte gespeichertes Spiel nicht lesen", e);
    return null;
  }
};

const hasSavedGame = computed(() => {
  const data = storedGame();
  return Boolean(data?.gameId && data?.playerId);
});

const router = useRouter();

const continueGame = () => {
  router.push({ name: "game" });
};

const newGame = () => {
  router.push({ name: "new" });
};
</script>
