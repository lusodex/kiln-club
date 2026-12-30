<script lang="ts">
  import { CalendarDays, Clock3, UserRound } from '@lucide/svelte';
  import { dateLabel, range, type Workshop } from './classes.ts';
  let { item }: { item: Pick<Workshop, 'day' | 'time' | 'teacher'> } = $props();
</script>

<div class="facts">
  <div class="line"><CalendarDays size={20} />{dateLabel(item.day)}</div>
  <div class="line"><Clock3 size={20} />{range(item.time)} <span class="muted">PT</span></div>
  <div class="line"><UserRound size={20} />With {item.teacher}</div>
</div>

<style>
  .facts {
    display: grid;
    gap: 12px;
  }
  .line span {
    margin-left: -7px;
  }
  @media (max-width: 600px) {
    .facts {
      gap: 8px;
    }
  }
</style>
