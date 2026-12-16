<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';
defineProps({ labelledby: { type: String, required: true }, kind: { type: String, default: '' } });
const emit = defineEmits(['close']);
const dialog = ref(null);
onMounted(() => dialog.value.showModal());
onBeforeUnmount(() => dialog.value?.close());
</script>
<template>
  <dialog ref="dialog" class="dialog animate__animated animate__fadeIn" :class="kind" :aria-labelledby="labelledby" @cancel.prevent="emit('close')" @click="event => { if (event.target === dialog) emit('close'); }">
    <slot />
  </dialog>
</template>