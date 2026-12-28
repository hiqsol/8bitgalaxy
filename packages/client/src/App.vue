<script setup lang="ts">
import Cover from './components/Cover.vue';
import Lobby from './components/Lobby.vue';
import PPScreen from './pp/PPScreen.vue';
import { game } from './session';
</script>

<template>
  <PPScreen v-if="game.view" />
  <div v-else class="pp-ui"><Lobby /></div>
  <div class="pp-ui"><Cover /></div>
</template>
