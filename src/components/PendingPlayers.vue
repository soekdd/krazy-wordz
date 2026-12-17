<template>
  <div aria-live="polite" class="text-center">
    <template v-if="names.length">
      <div class="text-body-2 text-medium-emphasis mb-2">Noch nicht fertig</div>
      <div class="d-flex flex-wrap justify-center ga-2">
        <v-chip v-for="(name, index) in names" :key="index" color="primary">
          {{ name }}
        </v-chip>
      </div>
    </template>
  </div>
</template>

<script setup>
defineProps({ names: { type: Array, default: () => [] } });
</script>
