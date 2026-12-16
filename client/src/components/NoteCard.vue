<script setup>
import AppIcon from './AppIcon.vue';
defineProps({ note: { type: Object, required: true }, busy: Boolean, index: { type: Number, default: 0 } });
const emit = defineEmits(['open', 'pin', 'delete', 'download']);
const formatDate = (value) => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value));
function action(event, name, note) {
  event.currentTarget.closest('details')?.removeAttribute('open');
  emit(name, note);
}
</script>
<template>
  <article class="note-card animate__animated animate__fadeIn" :class="`note-${note.color}`" :style="{ '--note-entry-delay': `${Math.min(index, 5) * 55}ms` }">
    <button class="note-body" @click="emit('open', note)"><h3>{{ note.title }}</h3><p>{{ note.content }}</p><span class="sr-only">Open note</span></button>
    <div class="note-footer">
      <div class="note-meta"><span class="color-dot" :title="`${note.color} note`" role="img" :aria-label="`${note.color} note`"></span><time :datetime="note.updatedAt">{{ formatDate(note.updatedAt) }}</time></div>
      <div class="note-tools">
        <button class="icon-button pin-button" :class="{ 'is-pinned': note.pinned }" :aria-label="`${note.pinned ? 'Unpin' : 'Pin'} ${note.title}`" :aria-pressed="note.pinned" :disabled="busy" @click="emit('pin', note)"><AppIcon name="Pin" :size="16" /></button>
        <details class="note-menu"><summary class="icon-button" :aria-label="`Actions for ${note.title}`"><AppIcon name="MoreHorizontal" :size="19" /></summary><div class="dropdown-menu"><button @click="action($event, 'open', note)"><AppIcon name="Pencil" :size="16" />Edit note</button><button @click="action($event, 'download', note)"><AppIcon name="Download" :size="16" />Download .txt</button><button class="danger-text" @click="action($event, 'delete', note)"><AppIcon name="Trash2" :size="16" />Delete note</button></div></details>
      </div>
    </div>
  </article>
</template>