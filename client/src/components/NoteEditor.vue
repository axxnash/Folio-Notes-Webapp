<script setup>
import { computed, nextTick, ref } from 'vue';
import AppIcon from './AppIcon.vue';
import BaseDialog from './BaseDialog.vue';
const props = defineProps({ note: Object, saving: Boolean, error: String, fields: Object });
const emit = defineEmits(['close', 'save']);
const original = { title: props.note?.title || '', content: props.note?.content || '', color: props.note?.color || 'paper', pinned: props.note?.pinned || false };
const form = ref({ ...original });
const localFields = ref({});
const discardPrompt = ref(false);
const titleInput = ref(null);
const contentInput = ref(null);
const errors = computed(() => ({ ...props.fields, ...localFields.value }));
const dirty = computed(() => Object.keys(original).some(key => form.value[key] !== original[key]));
const words = computed(() => form.value.content.trim() ? form.value.content.trim().split(/\s+/u).length : 0);
const colors = [{ id: 'paper', label: 'Paper' }, { id: 'peach', label: 'Peach' }, { id: 'sage', label: 'Sage' }, { id: 'lavender', label: 'Lavender' }, { id: 'sky', label: 'Sky' }];
function requestClose() {
  if (props.saving) return;
  if (dirty.value) discardPrompt.value = true;
  else emit('close');
}
async function submit() {
  localFields.value = {};
  if (!form.value.title.trim()) localFields.value.title = 'Give your note a title.';
  if (!form.value.content.trim()) localFields.value.content = 'Add a few words to your note.';
  if (Object.keys(localFields.value).length) {
    await nextTick();
    (localFields.value.title ? titleInput : contentInput).value?.focus();
    return;
  }
  emit('save', { ...form.value });
}
</script>
<template>
  <BaseDialog labelledby="editor-heading" kind="editor-dialog" @close="requestClose">
    <form novalidate @submit.prevent="submit">
      <div class="dialog-heading"><div><h2 id="editor-heading">{{ note ? 'Edit note' : 'New note' }}</h2></div><button class="icon-button" type="button" aria-label="Close editor" :disabled="saving" @click="requestClose"><AppIcon name="X" /></button></div>
      <div class="editor-content">
        <div v-if="error" class="error-banner" role="alert"><AppIcon name="AlertTriangle" :size="18" /><span>{{ error }}</span></div>
        <label class="field-label" for="note-title">Title <span>{{ form.title.length }}/120</span></label>
        <input id="note-title" ref="titleInput" v-model="form.title" class="title-input" :class="{ invalid: errors.title }" placeholder="Note title" maxlength="120" :disabled="saving" :aria-invalid="!!errors.title" :aria-describedby="errors.title ? 'title-error' : undefined" autofocus @input="delete localFields.title" />
        <p v-if="errors.title" id="title-error" class="field-error">{{ errors.title }}</p>
        <label class="field-label content-label" for="note-content">Content</label>
        <textarea id="note-content" ref="contentInput" v-model="form.content" placeholder="Write your note…" maxlength="20000" :disabled="saving" :aria-invalid="!!errors.content" :aria-describedby="errors.content ? 'content-error' : undefined" @input="delete localFields.content"></textarea>
        <p v-if="errors.content" id="content-error" class="field-error">{{ errors.content }}</p>
        <div class="editor-meta"><span>{{ words }} {{ words === 1 ? 'word' : 'words' }}</span><span>{{ form.content.length.toLocaleString() }}/20,000 characters</span></div>
        <div class="editor-options"><fieldset class="color-picker"><legend>Note color</legend><button v-for="color in colors" :key="color.id" type="button" class="color-option" :class="[`note-${color.id}`, { selected: form.color === color.id }]" :aria-label="color.label" :aria-pressed="form.color === color.id" :disabled="saving" @click="form.color = color.id"><AppIcon v-if="form.color === color.id" name="Check" :size="16" /></button></fieldset><button type="button" class="pin-toggle" :class="{ active: form.pinned }" :aria-pressed="form.pinned" :disabled="saving" @click="form.pinned = !form.pinned"><AppIcon name="Pin" :size="17" />{{ form.pinned ? 'Pinned note' : 'Pin note' }}</button></div>
        <div v-if="discardPrompt" class="discard-prompt" role="alert"><p>You have unsaved changes. Discard them?</p><div><button type="button" class="button button-small button-secondary" @click="discardPrompt = false">Keep editing</button><button type="button" class="button button-small button-danger" @click="emit('close')">Discard changes</button></div></div>
      </div>
      <div class="dialog-footer"><div class="footer-actions"><button type="button" class="button button-secondary" :disabled="saving" @click="requestClose">Cancel</button><button type="submit" class="button button-primary" :disabled="saving"><AppIcon :name="saving ? 'LoaderCircle' : 'Check'" :class="{ spinning: saving }" :size="18" />{{ saving ? 'Saving…' : note ? 'Save changes' : 'Create note' }}</button></div></div>
    </form>
  </BaseDialog>
</template>