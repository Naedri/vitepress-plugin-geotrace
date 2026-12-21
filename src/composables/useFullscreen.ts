import { computed, nextTick, onBeforeUnmount, onMounted, ref, type Ref } from "vue";

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => void | Promise<void>;
};
type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void | Promise<void>;
  webkitCancelFullScreen?: () => void;
};

export function useFullscreen(target: Ref<HTMLElement | null | undefined>, onResize: () => void) {
  const native = ref(false);
  const pseudo = ref(false);
  const isFullscreen = computed(() => native.value || pseudo.value);

  const getFullscreenElement = () =>
    document.fullscreenElement || (document as FullscreenDocument).webkitFullscreenElement;
  const notifyResize = async () => {
    await nextTick();
    onResize();
  };

  const syncFullscreen = () => {
    native.value = getFullscreenElement() === target.value;
    void notifyResize();
  };

  const togglePseudoFullscreen = async () => {
    pseudo.value = !pseudo.value;
    await notifyResize();
  };

  const toggleFullscreen = async () => {
    const element = target.value as FullscreenElement | undefined;
    if (!element) return;
    const doc = document as FullscreenDocument;
    const entering = !isFullscreen.value;

    try {
      if (pseudo.value) {
        await togglePseudoFullscreen();
      } else if (getFullscreenElement()) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
        else doc.webkitCancelFullScreen?.();
      } else if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.webkitRequestFullscreen) {
        await element.webkitRequestFullscreen();
      } else {
        await togglePseudoFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen toggle failed:", error);
      if (entering) await togglePseudoFullscreen();
    }
  };

  onMounted(() => {
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
  });
  onBeforeUnmount(() => {
    document.removeEventListener("fullscreenchange", syncFullscreen);
    document.removeEventListener("webkitfullscreenchange", syncFullscreen);
  });

  return { isFullscreen, isPseudoFullscreen: pseudo, toggleFullscreen };
}
