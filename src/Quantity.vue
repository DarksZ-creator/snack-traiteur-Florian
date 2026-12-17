<script setup>
defineProps({ meal: Object, count: Number });
defineEmits(["change"]);
</script>
<template>
  <span class="quantity" :class="{ single: !count }">
    <button
      v-if="count"
      :aria-label="'Retirer ' + meal.name"
      @click="$emit('change', -1)"
    >
      −
    </button>
    <strong v-if="count">{{ count }}</strong>
    <button
      :disabled="count >= 50"
      :aria-label="'Ajouter ' + meal.name"
      @click="$emit('change', 1)"
    >
      +
    </button>
  </span>
</template>
