// @ts-check
// Marks the transits page as started: every slot that is still empty after this is meant to be empty (a dismissed
// guide, a switched-off card), so the loading skeletons in loading.css stop showing there.

export function markPageReady() {
  document.documentElement.dataset.ready = 'true';
}
