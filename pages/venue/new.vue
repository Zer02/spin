<template>
  <main class="page">
    <div class="container">
      <div style="max-width:560px;margin:0 auto">
        <NuxtLink to="/explore" class="btn btn-ghost" style="margin-bottom:1.5rem">← Back to explore</NuxtLink>

        <div class="page-header" style="padding-top:1rem">
          <p class="eyebrow">Venues</p>
          <h1>Add a court</h1>
        </div>

        <div v-if="flash" class="flash" :class="`flash-${flashType}`">{{ flash }}</div>

        <div class="card" style="padding:1.75rem">
          <div class="form-grid">
            <div class="form-field span-2">
              <label class="field-label">Court / venue name *</label>
              <input v-model="form.name" class="input" placeholder="Central Park Tennis Courts" required />
            </div>

            <div class="form-field">
              <label class="field-label">Type</label>
              <select v-model="form.type" class="input">
                <option value="public">Public</option>
                <option value="park">Park</option>
                <option value="club">Club</option>
                <option value="indoor">Indoor</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div class="form-field">
              <label class="field-label">Surface</label>
              <select v-model="form.surface" class="input">
                <option value="hard">Hard</option>
                <option value="clay">Clay</option>
                <option value="grass">Grass</option>
                <option value="carpet">Carpet</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div class="form-field">
              <label class="field-label">Number of courts</label>
              <input v-model.number="form.courts" type="number" min="1" class="input" placeholder="4" />
            </div>

            <div class="form-field">
              <label class="field-label">City</label>
              <input v-model="form.city" class="input" placeholder="New York" />
            </div>

            <div class="form-field span-2">
              <label class="field-label">Address</label>
              <input v-model="form.address" class="input" placeholder="Mid-Park at 96th St" />
            </div>

            <div class="form-field">
              <label class="field-label">Latitude</label>
              <input v-model.number="form.lat" type="number" step="0.0000001" class="input" placeholder="40.7851" />
            </div>

            <div class="form-field">
              <label class="field-label">Longitude</label>
              <input v-model.number="form.lng" type="number" step="0.0000001" class="input" placeholder="-73.9683" />
            </div>

            <p class="span-2 muted" style="font-size:0.8rem">
              💡 Find lat/lng by right-clicking any location on
              <a href="https://maps.google.com" target="_blank" style="color:var(--serve)">Google Maps</a>
              → "What's here?"
            </p>
          </div>

          <button
            class="btn btn-primary"
            style="margin-top:1.5rem;width:100%;justify-content:center"
            :disabled="submitting || !form.name.trim()"
            @click="submit"
          >
            <span v-if="submitting" class="spinner" style="width:14px;height:14px" />
            <span v-else>Add venue</span>
          </button>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default', middleware: 'auth' })

const router    = useRouter()
const submitting = ref(false)
const flash      = ref('')
const flashType  = ref<'error'|'success'>('error')

const form = reactive({
  name: '', type: 'public', surface: 'hard', courts: 1,
  city: '', address: '', lat: null as number|null, lng: null as number|null,
})

async function submit() {
  submitting.value = true; flash.value = ''
  try {
    const data = await $fetch<{ id: string }>('/api/venues/create', { method: 'POST', body: form })
    router.push(`/venue/${data.id}`)
  } catch (e: any) {
    flash.value = e.data?.message ?? 'Failed to add venue'
    flashType.value = 'error'
    submitting.value = false
  }
}
</script>

<style scoped>
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.form-field { display: flex; flex-direction: column; }
.span-2 { grid-column: span 2; }
@media (max-width: 480px) { .form-grid { grid-template-columns: 1fr; } .span-2 { grid-column: span 1; } }
</style>
