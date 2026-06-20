<template>
  <main class="page">
    <div class="container">
      <section class="hero">
        <p class="eyebrow">Local Tennis Network</p>
        <h1>Find courts.<br /><em>Build rivalries.</em><br />Climb the ranks.</h1>
        <p class="hero-sub">
          SPIN connects local tennis players through Elo-rated leagues tied to real courts and parks near you.
        </p>
        <div class="hero-cta">
          <NuxtLink to="/explore" class="btn btn-primary" style="font-size:1rem;padding:0.75rem 2rem">
            Find courts near you →
          </NuxtLink>
          <NuxtLink to="/leaderboard" class="btn btn-ghost" style="font-size:1rem;padding:0.75rem 2rem">
            View leaderboard
          </NuxtLink>
        </div>
      </section>

      <div class="section-divider" style="margin:4rem 0" />

      <section class="features">
        <div class="feature-grid">
          <div class="feature-card card">
            <span class="feature-icon">📍</span>
            <h4>Court-based leagues</h4>
            <p>Every league is tied to a real venue — a park, club, or indoor facility near you.</p>
          </div>
          <div class="feature-card card">
            <span class="feature-icon">🎾</span>
            <h4>Challenge anyone</h4>
            <p>Send a match challenge, play, and both players confirm the result.</p>
          </div>
          <div class="feature-card card">
            <span class="feature-icon">📈</span>
            <h4>Live Elo ratings</h4>
            <p>Dynamic MMR that moves faster when you're new and stabilises as you play more.</p>
          </div>
          <div class="feature-card card">
            <span class="feature-icon">🏆</span>
            <h4>Seasonal invitationals</h4>
            <p>Top players in each league compete in end-of-season invitational events.</p>
          </div>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'default' })
</script>

<style scoped>
.hero { padding: 6rem 0 4rem; max-width: 700px; }
.hero h1 { margin: 0.75rem 0 1.25rem; }
.hero h1 em { font-style: italic; color: var(--serve); }
.hero-sub { font-size: 1.1rem; color: var(--txt-secondary); line-height: 1.7; margin-bottom: 2rem; max-width: 540px; }
.hero-cta { display: flex; gap: 1rem; flex-wrap: wrap; }
.feature-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px,1fr)); gap: 1rem; }
.feature-card { padding: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem; }
.feature-icon { font-size: 1.75rem; }
.feature-card h4 { font-size: 1rem; font-weight: 600; color: var(--txt-primary); }
.feature-card p  { font-size: 0.875rem; color: var(--txt-secondary); line-height: 1.6; }
</style>
