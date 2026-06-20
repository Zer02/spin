<template>
  <div class="venue-search">
    <input
      v-model="query"
      class="input"
      placeholder="Search venues…"
      @input="search"
      @focus="open = true"
    />
    <div v-if="open && results.length" class="dropdown card">
      <button
        v-for="v in results"
        :key="v.id"
        class="dropdown-item"
        @click="select(v)"
      >
        <span class="item-name">{{ v.name }}</span>
        <span class="item-meta">{{ v.city }} · {{ v.surface }}</span>
      </button>
      <NuxtLink to="/venue/new" class="dropdown-item add-link" @click="open = false">
        + Add a new venue
      </NuxtLink>
    </div>
    <div v-if="selected" class="selected-venue">
      <span class="venue-pin">📍 {{ selected.name }}</span>
      <button class="clear-btn" @click="clear">✕</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Venue } from '~/types'

const emit = defineEmits<{ (e: 'update:modelValue', id: string | null): void }>()

const client   = useSupabaseClient()
const query    = ref('')
const results  = ref<Venue[]>([])
const selected = ref<Venue | null>(null)
const open     = ref(false)

async function search() {
  if (!query.value.trim()) { results.value = []; return }
  const { data } = await client
    .from('venues')
    .select('*')
    .or(`name.ilike.%${query.value}%,city.ilike.%${query.value}%`)
    .limit(6)
  results.value = (data ?? []) as Venue[]
}

function select(v: Venue) {
  selected.value = v
  query.value    = ''
  results.value  = []
  open.value     = false
  emit('update:modelValue', v.id)
}

function clear() {
  selected.value = null
  emit('update:modelValue', null)
}

onClickOutside(ref(null), () => { open.value = false })
</script>

<style scoped>
.venue-search { position: relative; }
.dropdown { position: absolute; top: calc(100% + 4px); left: 0; right: 0; z-index: 50; overflow: hidden; }
.dropdown-item { display: flex; flex-direction: column; gap: 0.15rem; width: 100%; padding: 0.75rem 1rem; background: none; border: none; border-bottom: 1px solid var(--line); cursor: pointer; text-align: left; transition: background 0.1s; color: var(--txt-primary); font-family: var(--font-body); }
.dropdown-item:last-child { border-bottom: none; }
.dropdown-item:hover { background: var(--court-light); }
.item-name { font-size: 0.875rem; font-weight: 500; }
.item-meta { font-size: 0.75rem; color: var(--txt-muted); }
.add-link  { color: var(--serve); font-size: 0.875rem; font-weight: 500; text-decoration: none; }
.selected-venue { display: flex; align-items: center; justify-content: space-between; margin-top: 0.5rem; padding: 0.5rem 0.75rem; background: var(--court-light); border-radius: var(--radius-sm); border: 1px solid var(--line); }
.venue-pin  { font-size: 0.85rem; color: var(--sky); }
.clear-btn  { background: none; border: none; color: var(--txt-muted); cursor: pointer; font-size: 0.85rem; padding: 0.1rem; }
.clear-btn:hover { color: var(--txt-primary); }
</style>
