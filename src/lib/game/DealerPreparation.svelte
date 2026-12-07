<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { drawDealerScene, preparationDuration, preparationStage } from './dealer-scene';
  import type { Game } from './types';

  let { game, seat, active, preparing = $bindable(false) }: {
    game: Game;
    seat: number | null;
    active: boolean;
    preparing?: boolean;
  } = $props();

  let canvas: HTMLCanvasElement;
  let mounted = $state(false);
  let started = $state(false);
  let elapsed = $state(-1);
  let resolution = $state(1);
  let reducedMotion = false;
  let frame = 0;
  let initialDeck = 0;
  let initialChips: number[] = [];
  const ready = $derived(active && game.players.every((player) => player.connected));
  const stage = $derived(preparationStage(elapsed));

  function start() {
    started = true;
    preparing = true;
    initialDeck = game.deck_size;
    initialChips = game.players.map((player) => player.initial_chips);
    elapsed = 0;
    const startTime = performance.now();
    function tick(now: number) {
      const time = Math.min(preparationDuration, now - startTime);
      // Reduced motion keeps the four actions as still poses without arm sweeps.
      elapsed = reducedMotion
        ? time < 5000 ? 4500 : time < 9000 ? 8000 : time < 12000 ? 11250 : preparationDuration
        : time;
      if (time < preparationDuration) frame = requestAnimationFrame(tick);
      else preparing = false;
    }
    frame = requestAnimationFrame(tick);
  }

  $effect(() => {
    if (mounted && ready && !started) untrack(start);
  });

  $effect(() => {
    if (!mounted || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width = Math.round(800 * resolution);
    const height = Math.round(500 * resolution);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(resolution, 0, 0, resolution, 0, 0);
    drawDealerScene(ctx, elapsed, started ? initialDeck : game.deck_size,
      started ? initialChips : game.players.map((player) => player.initial_chips), seat);
  });

  onMount(() => {
    preparing = false;
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new ResizeObserver(([entry]) => {
      resolution = Math.max(0.1, entry.contentRect.width / 800 * (window.devicePixelRatio || 1));
    });
    observer.observe(canvas);
    mounted = true;
    return () => { observer.disconnect(); cancelAnimationFrame(frame); preparing = false; };
  });
</script>

<div class="dealer-table" aria-busy={preparing}>
  <canvas bind:this={canvas} aria-label={`${stage}. ${game.deck_size} cards; Player 1 starts with ${game.players[0].initial_chips} chips and Player 2 with ${game.players[1].initial_chips}.`}>
    A robot dealer prepares the deck, compares the starting chip stacks, and delivers them to the players.
  </canvas>
  <span class="sr-only" role="status">{stage}</span>
</div>

<style>
  .dealer-table { margin-top: 20px; overflow: hidden; border: 1px solid #34454f; border-radius: 20px; background: #101b26; }
  canvas { display: block; width: 100%; aspect-ratio: 8 / 5; }
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
