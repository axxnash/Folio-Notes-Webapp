<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import AppIcon from './components/AppIcon.vue';
import BaseDialog from './components/BaseDialog.vue';
import NoteCard from './components/NoteCard.vue';
import NoteEditor from './components/NoteEditor.vue';
import { notesApi } from './lib/api.js';

const notes = ref([]);
const loading = ref(true);
const loadError = ref('');
const query = ref('');
const section = ref('all');
const sort = ref('updated');
const view = ref('grid');
const editor = ref(null);
const saving = ref(false);
const editorError = ref('');
const editorFields = ref({});
const pendingDelete = ref(null);
const deleting = ref(false);
const deleteError = ref('');
const busyNotes = ref(new Set());
const showHelp = ref(false);
const toast = ref(null);
const searchInput = ref(null);
let toastTimer;
let mounted = true;
try { view.value = localStorage.getItem('folio-view') === 'list' ? 'list' : 'grid'; } catch { /* Storage is optional. */ }
const pinnedCount = computed(() => notes.value.filter(note => note.pinned).length);
const filteredNotes = computed(() => {
  const term = query.value.trim().toLocaleLowerCase();
  return notes.value.filter(note => (section.value !== 'pinned' || note.pinned) && (!term || `${note.title}\n${note.content}`.toLocaleLowerCase().includes(term))).sort((a, b) => {
    if (sort.value === 'title') return a.title.localeCompare(b.title) || a.id - b.id;
    if (sort.value === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt) || a.id - b.id;
    return new Date(b.updatedAt) - new Date(a.updatedAt) || b.id - a.id;
  });
});
const heading = computed(() => section.value === 'pinned' ? 'Pinned notes' : 'All notes');
function notify(message, error = false) {
  clearTimeout(toastTimer);
  toast.value = { message, error };
  toastTimer = setTimeout(() => { toast.value = null; }, 4500);
}
async function loadNotes() {
  loading.value = true;
  loadError.value = '';
  try {
    const data = await notesApi.list();
    if (mounted) notes.value = data;
  } catch (error) { if (mounted) loadError.value = error.message; }
  finally { if (mounted) loading.value = false; }
}
function navigate(value) { section.value = value; query.value = ''; }
function setView(value) { view.value = value; try { localStorage.setItem('folio-view', value); } catch { /* Still works without storage. */ } }
function openEditor(note = null) {
  editorError.value = '';
  editorFields.value = {};
  editor.value = { note };
}
async function saveNote(payload) {
  if (saving.value) return;
  saving.value = true;
  editorError.value = '';
  editorFields.value = {};
  const existing = editor.value.note;
  try {
    const note = existing ? await notesApi.update(existing.id, payload) : await notesApi.create(payload);
    notes.value = existing ? notes.value.map(item => item.id === note.id ? note : item) : [note, ...notes.value];
    editor.value = null;
    notify(existing ? 'Changes saved.' : 'Note created.');
  } catch (error) { editorError.value = error.message; editorFields.value = error.fields || {}; }
  finally { saving.value = false; }
}
async function togglePin(note) {
  if (busyNotes.value.has(note.id)) return;
  busyNotes.value = new Set([...busyNotes.value, note.id]);
  try {
    const updated = await notesApi.update(note.id, { ...note, pinned: !note.pinned });
    notes.value = notes.value.map(item => item.id === note.id ? updated : item);
    notify(updated.pinned ? 'Note pinned.' : 'Note unpinned.');
  } catch (error) { notify(error.message, true); }
  finally { const next = new Set(busyNotes.value); next.delete(note.id); busyNotes.value = next; }
}
function askDelete(note) { pendingDelete.value = note; deleteError.value = ''; }
async function deleteNote() {
  if (deleting.value) return;
  deleting.value = true;
  deleteError.value = '';
  try {
    await notesApi.remove(pendingDelete.value.id);
    notes.value = notes.value.filter(note => note.id !== pendingDelete.value.id);
    pendingDelete.value = null;
    notify('Note deleted.');
  } catch (error) { deleteError.value = error.message; }
  finally { deleting.value = false; }
}
function downloadNote(note) {
  const blob = new Blob([`${note.title}\n${'='.repeat(note.title.length)}\n\n${note.content}\n`], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${note.title.replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().slice(0, 80) || 'note'}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  notify('Note downloaded.');
}
function keyboard(event) {
  const typing = event.target instanceof HTMLElement && (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName) || event.target.isContentEditable);
  if (editor.value || pendingDelete.value || showHelp.value) return;
  if (event.key === 'Escape') query.value = '';
  if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key.toLowerCase() === 'n') { event.preventDefault(); openEditor(); }
  if (event.key === '/') { event.preventDefault(); searchInput.value?.focus(); }
}
function closeMenus(event) { document.querySelectorAll('.note-menu[open]').forEach(menu => { if (!menu.contains(event.target)) menu.removeAttribute('open'); }); }
onMounted(() => { loadNotes(); window.addEventListener('keydown', keyboard); document.addEventListener('click', closeMenus); });
onBeforeUnmount(() => { mounted = false; clearTimeout(toastTimer); window.removeEventListener('keydown', keyboard); document.removeEventListener('click', closeMenus); });
</script>

<template>
  <a class="skip-link" href="#notes-main">Skip to notes</a>
  <div class="app-shell">
    <header class="app-header">
      <div class="header-content">
        <a class="brand" href="/" aria-label="Folio home"><AppIcon name="FileText" :size="23" /><span>folio</span></a>
        <button class="help-button" @click="showHelp = true"><AppIcon name="CircleHelp" :size="18" /><span>Help</span></button>
      </div>
    </header>
    <main id="notes-main" class="main-content" tabindex="-1">
      <div class="section-heading animate__animated animate__fadeIn">
        <div><h1>Notes</h1><p>A place for your thoughts.</p></div>
        <button class="button button-primary" @click="openEditor()"><AppIcon name="Plus" :size="18" />New note</button>
      </div>
      <nav class="notes-tabs animate__animated animate__fadeIn" aria-label="Filter notes">
        <button :class="{ active: section === 'all' }" :aria-current="section === 'all' ? 'page' : undefined" @click="navigate('all')">All notes<span>{{ notes.length }}</span></button>
        <button :class="{ active: section === 'pinned' }" :aria-current="section === 'pinned' ? 'page' : undefined" @click="navigate('pinned')"><AppIcon name="Pin" :size="15" />Pinned<span>{{ pinnedCount }}</span></button>
      </nav>
      <section class="notes-section" :aria-label="heading">
        <div class="notes-toolbar animate__animated animate__fadeIn">
          <div class="search-box"><AppIcon name="Search" :size="18" /><input ref="searchInput" v-model="query" type="search" aria-label="Search notes" placeholder="Search notes" /><button v-if="query" class="icon-button" aria-label="Clear search" @click="query = ''"><AppIcon name="X" :size="16" /></button></div>
          <div class="toolbar-options">
            <div class="sort-control"><select v-model="sort" aria-label="Sort notes"><option value="updated">Last edited</option><option value="title">Title A–Z</option><option value="oldest">Oldest first</option></select><AppIcon name="ChevronDown" :size="14" /></div>
            <div class="view-toggle" role="group" aria-label="Note layout"><button class="icon-button" :class="{ selected: view === 'grid' }" aria-label="Grid view" :aria-pressed="view === 'grid'" @click="setView('grid')"><AppIcon name="LayoutGrid" :size="17" /></button><button class="icon-button" :class="{ selected: view === 'list' }" aria-label="List view" :aria-pressed="view === 'list'" @click="setView('list')"><AppIcon name="List" :size="18" /></button></div>
          </div>
        </div>
        <p v-if="query" class="search-results" role="status">{{ filteredNotes.length }} {{ filteredNotes.length === 1 ? 'result' : 'results' }} for “{{ query }}”</p>
        <div v-if="loading" class="notes-grid" aria-label="Loading notes" aria-busy="true"><div v-for="item in 6" :key="item" class="skeleton-card"><span></span><span></span><span></span></div></div>
        <div v-else-if="loadError" class="empty-state animate__animated animate__fadeIn"><AppIcon name="AlertTriangle" :size="24" /><h2>Unable to load notes</h2><p role="alert">{{ loadError }}</p><button class="button button-secondary" @click="loadNotes"><AppIcon name="RefreshCw" :size="16" />Try again</button></div>
        <div v-else-if="!filteredNotes.length" class="empty-state animate__animated animate__fadeIn"><AppIcon :name="query ? 'Search' : section === 'pinned' ? 'Pin' : 'FileText'" :size="25" /><h2>{{ query ? 'No notes found' : section === 'pinned' ? 'No pinned notes' : 'Your notes start here' }}</h2><p>{{ query ? 'Try a different search.' : section === 'pinned' ? 'Pin a note to find it here.' : 'Create your first note to get started.' }}</p><button v-if="query" class="button button-secondary" @click="query = ''">Clear search</button><button v-else-if="section === 'pinned'" class="button button-secondary" @click="navigate('all')">View all notes</button><button v-else class="button button-primary" @click="openEditor()"><AppIcon name="Plus" :size="17" />New note</button></div>
        <div v-else class="notes-grid" :class="{ 'notes-list': view === 'list' }"><NoteCard v-for="(note, index) in filteredNotes" :key="note.id" :note="note" :index="index" :busy="busyNotes.has(note.id)" @open="openEditor" @pin="togglePin" @delete="askDelete" @download="downloadNote" /></div>
      </section>
    </main>
  </div>
  <NoteEditor v-if="editor" :note="editor.note" :saving="saving" :error="editorError" :fields="editorFields" @close="editor = null" @save="saveNote" />
  <BaseDialog v-if="pendingDelete" labelledby="delete-heading" kind="confirm-dialog" @close="!deleting && (pendingDelete = null)">
    <div class="confirm-content"><div class="confirm-heading"><h2 id="delete-heading">Delete note?</h2><button class="icon-button" aria-label="Close delete confirmation" :disabled="deleting" @click="pendingDelete = null"><AppIcon name="X" /></button></div><p>“{{ pendingDelete.title }}” will be permanently deleted. This cannot be undone.</p><p v-if="deleteError" class="field-error" role="alert">{{ deleteError }}</p></div>
    <div class="dialog-footer"><button class="button button-secondary" :disabled="deleting" autofocus @click="pendingDelete = null">Cancel</button><button class="button button-danger" :disabled="deleting" @click="deleteNote"><AppIcon v-if="deleting" name="LoaderCircle" class="spinning" :size="17" />{{ deleting ? 'Deleting…' : 'Delete note' }}</button></div>
  </BaseDialog>
  <BaseDialog v-if="showHelp" labelledby="help-heading" kind="help-dialog" @close="showHelp = false">
    <div class="dialog-heading"><h2 id="help-heading">Using Folio</h2><button class="icon-button" aria-label="Close help" @click="showHelp = false"><AppIcon name="X" /></button></div>
    <div class="help-content"><p>Create a note with a title and content. Click any note to read or edit it.</p><div class="help-item"><AppIcon name="Pin" :size="18" /><p>Pin notes to find them in the Pinned tab.</p></div><div class="help-item"><AppIcon name="MoreHorizontal" :size="18" /><p>Use a note's menu to download it as text or delete it.</p></div><div class="keyboard-help"><span><kbd>N</kbd> New note</span><span><kbd>/</kbd> Search</span><span><kbd>Esc</kbd> Close</span></div><p class="help-footnote">This is a shared workspace without separate user accounts.</p></div>
  </BaseDialog>
  <Transition enter-active-class="animate__animated animate__fadeIn" leave-active-class="animate__animated animate__fadeOut"><div v-if="toast" class="toast-message" :class="{ 'toast-error': toast.error }" :role="toast.error ? 'alert' : 'status'"><AppIcon :name="toast.error ? 'AlertTriangle' : 'Check'" :size="18" /><span>{{ toast.message }}</span><button class="icon-button" aria-label="Dismiss notification" @click="toast = null"><AppIcon name="X" :size="16" /></button></div></Transition>
</template>