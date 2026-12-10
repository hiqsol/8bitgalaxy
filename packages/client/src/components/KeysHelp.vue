<script setup lang="ts">
import { game } from '../session';
import { KEYS, REPLAY_KEYS, ui } from '../ui';
</script>

<template>
  <div v-if="ui.help" class="keys-help panel" @click.stop="ui.help = false">
    <h2>Keys</h2>
    <table>
      <tr v-for="[key, what] in game.kind === 'replay' ? REPLAY_KEYS : KEYS" :key="key">
        <th>{{ key }}</th>
        <td>{{ what }}</td>
      </tr>
    </table>
    <p class="muted">click or Esc to close</p>
  </div>
</template>

<style scoped>
.keys-help { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 900; max-width: 640px; background: rgba(0, 0, 0, 0.94); }
th { text-align: right; white-space: nowrap; padding: 2px 12px 2px 0; vertical-align: top; }
td { padding: 2px 0; }
</style>
