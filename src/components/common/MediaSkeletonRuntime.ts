const SKIP_SRC_RE = /^(?:data:|blob:|javascript:)/i;
const SVG_SRC_RE = /\.svg(?:[?#]|$)/i;
const REVEAL_MS = 380;

interface ManagedImgState {
  gen: number;
  origSrc: string;
  fadeTimer: number | null;
  onLoad: () => void;
  onError: () => void;
}

const STATES = new WeakMap<HTMLImageElement, ManagedImgState>();

function revealLoaded(img: HTMLImageElement, state: ManagedImgState, myGen: number): void {
  if (state.gen !== myGen) return;
  const finish = (): void => {
    if (state.gen !== myGen) return;
    img.dataset.lkMediaState = "loaded";
    if (state.fadeTimer !== null) window.clearTimeout(state.fadeTimer);
    state.fadeTimer = window.setTimeout(() => {
      if (state.gen === myGen) state.fadeTimer = null;
    }, REVEAL_MS);
  };
  if (typeof img.decode === "function") {
    img.decode().then(finish, finish);
  } else {
    finish();
  }
}

function manageImage(img: HTMLImageElement): void {
  const rawSrc = (img.getAttribute("src") || "").trim();
  if (!rawSrc || SKIP_SRC_RE.test(rawSrc) || SVG_SRC_RE.test(rawSrc)) return;

  let state = STATES.get(img);
  if (state && state.origSrc === rawSrc) {
    if (img.complete && img.naturalWidth > 0 && img.dataset.lkMediaState === "loading") {
      revealLoaded(img, state, state.gen);
    }
    return;
  }

  if (state) {
    state.gen += 1;
    state.origSrc = rawSrc;
  } else {
    const nextState: ManagedImgState = {
      gen: 1,
      origSrc: rawSrc,
      fadeTimer: null,
      onLoad: () => {
        const s = STATES.get(img);
        if (s && img.naturalWidth > 0) revealLoaded(img, s, s.gen);
      },
      onError: () => {
        img.dataset.lkMediaState = "error";
      },
    };
    img.addEventListener("load", nextState.onLoad);
    img.addEventListener("error", nextState.onError);
    STATES.set(img, nextState);
    state = nextState;
  }

  if (img.complete && img.naturalWidth > 0) {
    delete img.dataset.lkMediaState;
    return;
  }
  img.dataset.lkMediaState = "loading";
}

function scanSubtree(root: ParentNode): void {
  if (root instanceof HTMLImageElement) {
    manageImage(root);
    return;
  }
  root.querySelectorAll("img").forEach(manageImage);
}

export function installMediaSkeletonRuntime(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const win = window as Window & { __LK_MEDIA_SKELETON_INSTALLED__?: boolean };
  if (win.__LK_MEDIA_SKELETON_INSTALLED__) return;
  win.__LK_MEDIA_SKELETON_INSTALLED__ = true;

  const boot = (): void => {
    scanSubtree(document);
    const target = document.body || document.documentElement;
    if (!target || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes" && m.target instanceof HTMLImageElement) {
          manageImage(m.target);
        } else if (m.type === "childList") {
          m.addedNodes.forEach((node) => {
            if (node instanceof HTMLElement) scanSubtree(node);
          });
        }
      }
    });
    observer.observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
}
