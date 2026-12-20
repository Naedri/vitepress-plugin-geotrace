import { onBeforeUnmount, onMounted, ref } from "vue";

// Tracks VitePress dark mode via the `dark` class on <html>
export function useMapTheme() {
  // Start false: SSR has no document; the client sets the real value on mount
  const isDark = ref(false);
  let observer: MutationObserver | undefined;

  onMounted(() => {
    isDark.value = document.documentElement.classList.contains("dark");
    observer = new MutationObserver(() => {
      isDark.value = document.documentElement.classList.contains("dark");
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  });

  onBeforeUnmount(() => observer?.disconnect());

  return { isDark };
}
