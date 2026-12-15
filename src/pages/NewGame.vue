<template>
  <v-app>
    <v-main class="page-shell">
      <v-container class="page-container py-8" max-width="1100">
        <v-row justify="center">
          <v-col cols="12">
            <v-card elevation="8" class="page-card pa-6">
              <v-card-title class="responsive-header d-flex align-center justify-space-between flex-wrap">
                <div>
                  <div class="text-h4 font-weight-bold">Neues Spiel erstellen</div>
                  <div class="text-body-1 text-medium-emphasis">
                    Spieleranzahl wählen, Links teilen, losspielen.
                  </div>
                </div>
                <v-avatar size="56" color="primary" class="elevation-6">
                  <v-icon icon="mdi-cards-playing-outline"></v-icon>
                </v-avatar>
              </v-card-title>

              <v-card-text>
                <div class="text-subtitle-1 font-weight-medium mb-3">
                  Wie viele spielen mit?
                </div>
                <v-row dense class="mb-4">
                  <v-col
                    v-for="count in playerOptions"
                    :key="count"
                    cols="6"
                    sm="4"
                    md="3"
                  >
                    <v-btn
                      block
                      color="primary"
                      variant="flat"
                      size="large"
                      :loading="loading && selectedCount === count"
                      :disabled="loading"
                      @click="createGame(count)"
                    >
                      {{ count }} Spieler
                    </v-btn>
                  </v-col>
                </v-row>
                <v-alert v-if="error" type="error" class="mb-4">
                  {{ error }}
                </v-alert>

                <template v-if="game">
                  <v-divider class="my-6"></v-divider>
                  <div class="d-flex align-center justify-space-between flex-wrap mb-2">
                    <div class="text-subtitle-1 font-weight-medium">
                      Lade deine Mitspieler ein
                    </div>
                    <v-chip color="primary" variant="tonal" class="font-weight-medium">
                      Spielcode: {{ game.id }}
                    </v-chip>
                  </div>

                  <v-window v-model="currentIndex" show-arrows class="rounded-lg elevation-2">
                    <v-window-item
                      v-for="(playerKey, idx) in players"
                      :key="playerKey"
                      :value="idx"
                    >
                      <v-row align="stretch">
                        <v-col cols="12" md="6" class="d-flex flex-column">
                          <div class="text-h5 font-weight-bold mb-1">
                            {{ playerLabel(idx) }}
                          </div>
                          <div class="text-body-2 text-medium-emphasis mb-4">
                            Link verschicken oder QR scannen lassen.
                          </div>

                          <v-text-field
                            density="comfortable"
                            variant="outlined"
                            :model-value="shareUrlFor(idx)"
                            readonly
                            hide-details
                            label="Spiel-Link"
                            prepend-inner-icon="mdi-link-variant"
                            class="mb-3"
                          ></v-text-field>

                          <div class="share-actions d-flex flex-wrap ga-2">
                            <v-btn
                              color="primary"
                              variant="flat"
                              prepend-icon="mdi-content-copy"
                              @click="copyLink(idx)"
                            >
                              Kopieren
                            </v-btn>
                            <v-btn
                              color="success"
                              variant="tonal"
                              prepend-icon="mdi-whatsapp"
                              :href="whatsappLinkFor(idx)"
                              target="_blank"
                            >
                              WhatsApp
                            </v-btn>
                            <v-btn
                              color="info"
                              variant="tonal"
                              prepend-icon="mdi-message-text"
                              :href="signalLinkFor(idx)"
                              target="_blank"
                            >
                              Signal
                            </v-btn>
                          </div>
                        </v-col>

                        <v-col cols="12" md="6" class="d-flex justify-center align-center">
                          <v-sheet class="pa-4 rounded-xl text-center" elevation="4" color="surface">
                            <div class="text-subtitle-2 text-medium-emphasis mb-3">QR-Code</div>
                            <div class="qr" v-html="qrFor(idx)"></div>
                          </v-sheet>
                        </v-col>
                      </v-row>
                    </v-window-item>
                  </v-window>

                  <div class="responsive-actions d-flex align-center justify-space-between flex-wrap mt-4">
                    <div class="text-body-2 text-medium-emphasis">
                      Link {{ currentPosition }}
                    </div>
                    <div class="d-flex align-center flex-wrap ga-2">
                      <v-btn
                        variant="text"
                        prepend-icon="mdi-chevron-left"
                        :disabled="currentIndex === 0"
                        @click="currentIndex = Math.max(0, currentIndex - 1)"
                      >
                        Zurück
                      </v-btn>
                      <v-btn
                        variant="text"
                        append-icon="mdi-chevron-right"
                        :disabled="currentIndex >= players.length - 1"
                        @click="currentIndex = Math.min(players.length - 1, currentIndex + 1)"
                      >
                        Weiter
                      </v-btn>
                      <v-btn
                        color="primary"
                        prepend-icon="mdi-play-circle"
                        :disabled="!canStart"
                        @click="startGame"
                      >
                        Spiel starten
                      </v-btn>
                    </div>
                  </div>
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
import { computed, ref } from "vue";
import qrcode from "qrcode-generator";

import { useRouter } from "vue-router";

const playerOptions = [3, 4, 5, 6, 7, 8];

const buildQr = (value) => {
  const qr = qrcode(0, "M");
  qr.addData(value);
  qr.make();
  return qr.createImgTag(8, 0);
};

const router = useRouter();

const loading = ref(false);
const selectedCount = ref(null);
const game = ref(null);
const myId = ref("");
const currentIndex = ref(1);
const error = ref("");

const players = computed(() => (game.value ? Object.keys(game.value.players) : []));

const canStart = computed(() => Boolean(game.value && myId.value));

const currentPosition = computed(
  () => `${Math.min(currentIndex.value + 1, players.value.length)} / ${players.value.length || 1}`
);

const createGame = async (count) => {
  loading.value = true;
  selectedCount.value = count;
  error.value = "";
  try {
    const response = await fetch(`/app/newGame/${count}`);
    if (!response.ok) {
      throw new Error(`Fehler beim Erstellen (${response.statusText})`);
    }
    const data = await response.json();
    game.value = data;
    const keys = Object.keys(data.players);
    myId.value = keys[0];
    currentIndex.value = Math.min(1, keys.length - 1);
    const krazy = {
      gameId: data.id,
      playerId: myId.value,
      playerName: data.players[myId.value].name ?? "",
    };
    localStorage.setItem("krazy", JSON.stringify(krazy));
  } catch (e) {
    error.value = e.message;
    console.error(e);
  } finally {
    loading.value = false;
    selectedCount.value = null;
  }
};

const shareUrlFor = (idx) => {
  if (!game.value) return "";
  const key = players.value[idx];
  if (!key) return "";
  const resolved = router.resolve({
    name: "game",
    query: { gameId: game.value.id, playerId: key },
  });
  return new URL(resolved.href, window.location.origin).toString();
};

const playerLabel = (idx) => (idx === 0 ? "Du (Spieler 1)" : `Spieler #${idx + 1}`);

const whatsappLinkFor = (idx) => {
  const text = `Krazy Wordz, spiele mit mir:\n\n${shareUrlFor(idx)}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
};

const signalLinkFor = (idx) => {
  const text = `Krazy Wordz, spiele mit mir:\n\n${shareUrlFor(idx)}`;
  return `signal://send?text=${encodeURIComponent(text)}`;
};

const qrFor = (idx) => {
  const url = shareUrlFor(idx);
  return url ? buildQr(url) : "";
};

const copyLink = async (idx) => {
  const url = shareUrlFor(idx);
  if (!url || !navigator.clipboard) return;
  try {
    await navigator.clipboard.writeText(url);
  } catch (e) {
    console.error("Clipboard Fehler", e);
  }
};

const startGame = () => {
  if (!canStart.value) return;
  router.push({
    name: "game",
    query: { gameId: game.value.id, playerId: myId.value },
  });
};
</script>
