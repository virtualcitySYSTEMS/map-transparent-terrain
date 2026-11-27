import type { InteractionEvent } from '@vcmap/core';
import { AbstractInteraction, EventType } from '@vcmap/core';
import type { Coordinate } from 'ol/coordinate';

class TransparentTerrainInteraction extends AbstractInteraction {
  private readonly _cb: (position: Coordinate) => void;

  paused = false;

  constructor(cb: (position: Coordinate) => void) {
    super(EventType.CLICKMOVE);
    this._cb = cb;
    this.setActive();
  }

  pipe(event: InteractionEvent): Promise<InteractionEvent> {
    if (event.type & EventType.MOVE) {
      if (event.position && !event.position.every((val) => val === 0)) {
        this._cb(event.position);
      }
    } else if (event.type & EventType.CLICK) {
      if (!this.paused) {
        this.pin();
      } else if (
        event.feature &&
        (event.feature.getId()! as string).startsWith('transparentTerrainBox')
      ) {
        this.unpin();
      }
    }
    return Promise.resolve(event);
  }

  /** Stops following the mouse, only listening for clicks to unpin again. */
  pin(): void {
    this.paused = true;
    this.setActive(EventType.CLICK);
  }

  /** Follows the mouse again. */
  unpin(): void {
    this.paused = false;
    this.setActive(EventType.CLICKMOVE);
  }
}

export default TransparentTerrainInteraction;
