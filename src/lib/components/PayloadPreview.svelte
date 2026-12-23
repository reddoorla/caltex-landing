<script lang="ts">
  import { beforeNavigate, goto, invalidateAll } from "$app/navigation";
  import { page } from "$app/state";
  import { onMount } from "svelte";

  // SPIKE: the preview bar, and the listener that re-reads the draft when the
  // Payload admin saves while this page sits in its live-preview frame.
  onMount(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "payload-document-event") invalidateAll();
    };
    window.addEventListener("message", onMessage);
    if (window.parent !== window) {
      window.parent.postMessage({ type: "payload-live-preview", ready: true }, "*");
    }
    return () => window.removeEventListener("message", onMessage);
  });

  // Links on a preview page stay in the preview.
  beforeNavigate((navigation) => {
    const to = navigation.to;
    if (!to || to.url.origin !== location.origin) return;
    if (to.url.pathname.startsWith("/preview") || to.url.pathname.startsWith("/api/")) return;
    navigation.cancel();
    goto(`/preview${to.url.pathname === "/" ? "" : to.url.pathname}${page.url.search}`);
  });

  let published = $derived(page.url.pathname.replace(/^\/preview/, "") || "/");
</script>

<div
  class="fixed bottom-4 left-4 z-50 flex items-center gap-4 rounded-lg bg-dark px-4 py-2 text-sm text-white shadow-lg"
>
  <span>Preview: unpublished changes</span>
  <a class="underline" href="/api/preview?end&path={encodeURIComponent(published)}" data-sveltekit-reload>
    Exit
  </a>
</div>
