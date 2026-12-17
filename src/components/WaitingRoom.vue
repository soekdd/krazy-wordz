<template>
  <div class="room">
    <section class="text-center">
      <slot />
      <v-progress-circular
        class="my-4" size="88" width="10" color="primary"
        :model-value="progress.numFinished / progress.numPlayers * 100"
      >
        {{ progress.numFinished }} / {{ progress.numPlayers }}
      </v-progress-circular>
      <PendingPlayers :names="progress.pendingNames" />
      <div class="ranking">
        <h3><v-icon color="amber-darken-2" size="21">mdi-trophy</v-icon> Rangliste im Wartespiel</h3>
        <ol>
          <li v-for="row in ranking" :key="row.seat" :class="{ own: row.seat === turn?.seat }">
            <span>{{ row.name }}{{ row.seat === turn?.seat ? ' (du)' : '' }}</span>
            <strong>{{ row.score }} {{ row.score === 1 ? 'Punkt' : 'Punkte' }}</strong>
          </li>
        </ol>
      </div>
    </section>
    <section class="play text-center">
      <h2>Finde den Ausreißer</h2>
      <p class="text-body-2">Tippe auf den Buchstaben, der nur einmal vorkommt.</p>
      <v-btn v-if="failed" class="mt-4" @click="play()">Erneut versuchen</v-btn>
      <template v-else-if="turn">
        <div class="stats" role="status">
          <span>{{ turn.score }} {{ turn.score === 1 ? 'Punkt' : 'Punkte' }}</span>
          <span v-if="turn.correct === false" class="text-error">Daneben!</span>
          <span v-else><v-icon size="18" color="deep-orange">mdi-fire</v-icon> {{ turn.streak }} in Folge</span>
        </div>
        <div class="tiles" :style="{ gridTemplateColumns: 'repeat(' + turn.board.size + ', 1fr)' }">
          <button
            v-for="(tile, index) in turn.board.tiles" :key="index"
            type="button" :aria-disabled="busy" @click="play(index)"
          >
            <span :style="{ transform: 'rotate(' + tile.angle + 'deg)' }">{{ tile.letter }}</span>
          </button>
        </div>
      </template>
      <v-progress-circular v-else indeterminate class="mt-6" />
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from "vue";
import PendingPlayers from "./PendingPlayers.vue";

const props = defineProps({ progress: Object, gameId: String, playerId: String });
const turn = ref(null);
const busy = ref(false);
const failed = ref(false);
const ranking = computed(() => props.progress.scores.map(row =>
  row.seat === turn.value?.seat ? { ...row, score: turn.value.score } : row
).sort((a, b) => b.score - a.score));

async function play(index) {
  if (busy.value) return;
  busy.value = true;
  failed.value = false;
  try {
    const response = await fetch(`/app/waiting/${props.gameId}/${props.progress.phase}/${props.playerId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(index === undefined ? {} : { id: turn.value.board.id, index }),
    });
    if (response.status === 409) return;
    if (!response.ok) throw new Error(response.statusText);
    turn.value = await response.json();
  } catch {
    failed.value = true;
  } finally {
    busy.value = false;
  }
}
onMounted(() => play());
</script>

<style scoped>
.room { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; align-items: center; }
.ranking { margin: 24px auto 0; max-width: 380px; }
h3 { font-size: 1rem; margin-bottom: 10px; }
li, .stats { display: flex; justify-content: space-between; gap: 10px; align-items: center; }
li { padding: 8px 14px; border-radius: 12px; text-align: left; }
li span { overflow-wrap: anywhere; }
strong { white-space: nowrap; }
.own { background: #e9efff; color: #284ab9; }
.play { background: #f0f3ff; border-radius: 22px; padding: clamp(12px, 2vw, 26px); color: #192955; }
h2 { font-size: 1.35rem; margin-bottom: 4px; }
.stats, .tiles { max-width: 360px; margin: 14px auto; }
.stats { font-weight: 700; }
.tiles { display: grid; gap: 7px; margin-bottom: 4px; }
button { display: grid; place-items: center; aspect-ratio: 1; background: white; border-radius: 14%; box-shadow: 0 3px 0 #ced7f3; font: bold clamp(22px, 5vw, 36px) system-ui; touch-action: manipulation; }
button:active { transform: translateY(2px); background: #dde6ff; }
button:focus-visible { outline: 3px solid #375de4; }
@media (max-width: 740px) {
  .room { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .ranking { margin-top: 12px; }
  .ranking ol { max-height: 120px; overflow-y: auto; }
}
</style>
