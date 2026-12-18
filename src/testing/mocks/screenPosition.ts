// jsdom lays nothing out, so a test says itself what is near the screen

type Watched = { element: Element; notify: (isNear: boolean) => void };

// Whether all that is watched starts near the screen, until `move` says otherwise
export const mockScreenPosition = ({ isNear }: { isNear: boolean }) => {
  const watched = new Set<Watched>();

  globalThis.IntersectionObserver = class {
    private readonly own = new Set<Watched>();
    private readonly callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }

    observe(element: Element) {
      const item: Watched = {
        element,
        notify: (isIntersecting) =>
          this.callback(
            [{ isIntersecting, target: element } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          ),
      };
      this.own.add(item);
      watched.add(item);
      // As a browser does, which reports once as it starts to watch
      item.notify(isNear);
    }

    disconnect() {
      this.own.forEach((item) => watched.delete(item));
      this.own.clear();
    }
  } as unknown as typeof IntersectionObserver;

  return {
    move: (isNear: boolean) =>
      [...watched].forEach(({ notify }) => notify(isNear)),
    watchedCount: () => watched.size,
  };
};
