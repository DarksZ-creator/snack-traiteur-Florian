<script setup>
defineProps({ meal: Object });
</script>
<template>
  <span class="plate"
    ><img v-if="meal.photo" :src="meal.photo" :alt="meal.name" /><img
      v-else
      src="./art/logo.svg"
      alt=""
  /></span>
</template>
