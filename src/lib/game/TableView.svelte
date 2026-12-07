<script lang="ts">
  import { Application } from "pixi.js";
  import { onMount } from "svelte";
  import { Tween } from "svelte/motion";
  import { PokerTable } from "./poker-table";
  import { TableCamera } from "./table-camera";
  import type { Gaze } from "./types";

  let { view, onViewChange }: { view: Gaze; onViewChange: (view: Gaze) => void } = $props();
  let host: HTMLDivElement;
  let scene = $state.raw<{ table: PokerTable; app: Application }>();
  let failed = $state(false);
  const camera = new TableCamera();
  const progress = Tween.of(() => Number(view === "table"), { duration: 140 });

  $effect(() => {
    if (!scene) return;
    scene.table.draw(progress.current);
    scene.app.render();
  });

  onMount(() => {
    const app = new Application();
    let disposed = false;
    let initialized = false;

    void app.init({
      width: camera.size,
      height: camera.size,
      background: "#555555",
      antialias: true,
      autoStart: false,
    }).then(() => {
      initialized = true;
      if (disposed) {
        app.destroy(true, { children: true });
        return;
      }

      const table = new PokerTable(app.stage, camera);
      app.canvas.setAttribute("role", "img");
      app.canvas.setAttribute("aria-label", "Poker table and betting zone");
      host.appendChild(app.canvas);
      scene = { table, app };
    }).catch(() => {
      if (!disposed) failed = true;
    });

    return () => {
      disposed = true;
      if (initialized) app.destroy(true, { children: true });
    };
  });

</script>

<div class="table" bind:this={host}></div>
{#if failed}
  <p role="status">Could not display the poker table.</p>
{/if}
<div class="view-controls">
  <fieldset>
    <legend>View</legend>
    <label>
      <input type="radio" name="view" value="opponent" checked={view === "opponent"} onchange={() => onViewChange("opponent")} />
      Opponent view
    </label>
    <label>
      <input type="radio" name="view" value="table" checked={view === "table"} onchange={() => onViewChange("table")} />
      Table view
    </label>
  </fieldset>
</div>

<style>
  .table {
    display: flex;
    justify-content: center;
  }

  .view-controls {
    display: flex;
    max-width: 852px;
    margin: 0 auto;
    padding: 20px 24px;
    color: #fff8eb;
    font: 14px system-ui, sans-serif;
  }

  fieldset {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 20px;
    flex: 1 1 100%;
    margin: 0;
    padding: 12px;
    border: 1px solid #59616d;
    border-radius: 6px;
  }

  label {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  input[type="radio"] {
    margin: 0;
    accent-color: #bbaa33;
  }
</style>
