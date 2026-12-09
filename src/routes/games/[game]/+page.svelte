<script lang="ts">
  import { page } from "$app/state";
  import { onMount, getContext } from "svelte";
  import TableView from "$lib/game/TableView.svelte";
  import type { GameClient } from "$lib/game/game-client.svelte";
  import type { Role } from "$lib/game/types";

  const client = getContext<GameClient>("game-client");

  const opponent = $derived(client.state.seat === null ? undefined : client.state.game?.players.find(
    (player) => player.seat !== client.state.seat,
  ));

  const player = $derived(client.state.game?.players.find(
    (player) => player.seat === client.state.seat,
  ));
  const playersReady = $derived(Boolean(player?.connected && opponent?.connected));

  async function loadGame() {
    const gameId = page.params.game;
    if (!gameId) return;

    if (client.state.gameId === gameId && client.state.status === "connected") return;

    client.state.gameId = gameId;
    await client.getGameInfo();

    const requestedRole = page.url.searchParams.get("role");
    if (
      client.state.game &&
      (requestedRole === "player" || requestedRole === "spectator")
    ) {
      client.joinGame(requestedRole as Role);
    }
  }

  onMount(() => {
    void loadGame();
    return () => client.leaveGame();
  });
</script>

<svelte:head>
  <title>{client.state.game?.name ?? page.params.game} | Indian Poker</title>
</svelte:head>

<main class="game-screen">
  {#if client.state.game}
    <TableView
      view={client.state.view}
      opponentConnected={opponent?.connected ?? false}
      opponentDisplayName={opponent?.display_name ?? null}
      ownInitialChips={playersReady ? player?.initial_chips ?? 0 : 0}
      opponentInitialChips={playersReady ? opponent?.initial_chips ?? 0 : 0}
      onViewChange={(view) => (client.state.view = view)}
    />
  {/if}

  {#if client.state.error}
    <p role="alert">{client.state.error}</p>
  {/if}
</main>

<style>
  :global(body:has(.game-screen)) {
    margin: 0;
    background: #17191d;
    color: #fff8eb;
  }
</style>
