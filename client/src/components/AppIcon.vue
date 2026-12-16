<script setup>
import { FileText, Pin, Search, Plus, LayoutGrid, List, MoreHorizontal, Trash2, Pencil, Download, X, Check, ChevronDown, Menu, ArrowDownWideNarrow, Sparkles, LoaderCircle, RefreshCw, Keyboard, FolderOpen, AlertTriangle, Lightbulb, BookOpen, CircleHelp, CheckCheck, Feather } from '@lucide/vue';
defineProps({ name: String, size: { type: Number, default: 20 }, strokeWidth: { type: Number, default: 1.8 } });
const icons = { FileText, Pin, Search, Plus, LayoutGrid, List, MoreHorizontal, Trash2, Pencil, Download, X, Check, ChevronDown, Menu, ArrowDownWideNarrow, Sparkles, LoaderCircle, RefreshCw, Keyboard, FolderOpen, AlertTriangle, Lightbulb, BookOpen, CircleHelp, CheckCheck, Feather };
</script>
<template><component :is="icons[name] || FileText" :size="size" :stroke-width="strokeWidth" aria-hidden="true" /></template>