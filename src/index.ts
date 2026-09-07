import { CesiumMap, moduleIdSymbol } from '@vcmap/core';
import type { VcsPlugin, VcsUiApp } from '@vcmap/ui';
import { getLogger } from '@vcsuite/logger';
import { name, version, mapVersion } from '../package.json';
import { addToolButtons } from './util/toolbox.js';
import type { TransparentTerrainState } from './transparentTerrainManager.js';
import TransparentTerrainManager from './transparentTerrainManager.js';
import setupTerrainWindow from './window/setup.js';
import { createCategory } from './category/transparentTerrainCategory.js';
import { TransparentTerrainType } from './mode/terrainMode.js';
import ActivateTransparentTerrainCallback from './callbacks/activateTransparentTerrainCallback.js';
import DeactivateTransparentTerrainCallback from './callbacks/deactivateTransparentTerrainCallback.js';

export type TransparentTerrainPlugin = VcsPlugin<
  Record<string, never>,
  TransparentTerrainState
> & {
  /** Activates transparent terrain from the given state. Defaults to the global mode. */
  activate: (state?: TransparentTerrainState) => void;
  /** Deactivates the currently active transparent terrain mode. */
  deactivate: () => void;
};

const callbackClasses = [
  ActivateTransparentTerrainCallback,
  DeactivateTransparentTerrainCallback,
];

export default function transparentTerrainPlugin(): TransparentTerrainPlugin {
  let pluginManager: TransparentTerrainManager | undefined;
  let destroy = (): void => {};
  let destroyed = false;

  return {
    get name(): string {
      return name;
    },
    get version(): string {
      return version;
    },
    get mapVersion(): string {
      return mapVersion;
    },
    async initialize(
      vcsUiApp: VcsUiApp,
      state?: TransparentTerrainState,
    ): Promise<void> {
      const terrainManager = new TransparentTerrainManager(vcsUiApp);
      const {
        category,
        collectionComponent,
        destroy: destroyCategory,
      } = await createCategory(vcsUiApp, this[moduleIdSymbol]);
      if (destroyed) {
        // the plugin was removed while awaiting the category
        destroyCategory();
        return;
      }

      const {
        destroy: destroyTerrainWindow,
        windowId,
        openWindow,
      } = setupTerrainWindow(
        vcsUiApp,
        terrainManager,
        collectionComponent,
        category,
      );

      const destroyButtons = addToolButtons(
        vcsUiApp,
        terrainManager,
        windowId,
        openWindow,
      );

      // only expose the plugin API and callbacks once the UI is set up
      callbackClasses.forEach((callbackClass) => {
        vcsUiApp.callbackClassRegistry.registerClass(
          this[moduleIdSymbol],
          callbackClass.className,
          callbackClass,
        );
      });
      pluginManager = terrainManager;

      // apply the initial state (e.g. from the URL) once a 3D map is available.
      // Modules may activate a 2D map first, before the 3D map is activated.
      let removeMapActivatedListener = (): void => {};
      if (state?.t) {
        if (vcsUiApp.maps.activeMap instanceof CesiumMap) {
          terrainManager.setState(state);
        } else {
          removeMapActivatedListener =
            vcsUiApp.maps.mapActivated.addEventListener((map) => {
              if (map instanceof CesiumMap) {
                removeMapActivatedListener();
                terrainManager.setState(state);
              }
            });
        }
      }

      destroy = (): void => {
        // stop the active mode first, while the scene and interactions are still intact
        pluginManager?.destroy();
        pluginManager = undefined;
        callbackClasses.forEach((callbackClass) => {
          vcsUiApp.callbackClassRegistry.unregisterClass(
            this[moduleIdSymbol],
            callbackClass.className,
          );
        });
        removeMapActivatedListener();
        destroyButtons();
        destroyCategory();
        destroyTerrainWindow();
      };
    },
    activate(state: TransparentTerrainState = {}): void {
      if (!pluginManager) {
        getLogger(name).error('Cannot activate plugin before initialization');
        return;
      }
      pluginManager.setState(state);
    },
    deactivate(): void {
      pluginManager?.stop();
    },
    getState(): TransparentTerrainState {
      return pluginManager?.getState() ?? {};
    },
    i18n: {
      en: {
        transparentTerrain: {
          header: {
            title: 'Transparent Terrain',
          },
          create: {
            tooltip: {
              [TransparentTerrainType.Box]: 'Create ground excavation area',
              [TransparentTerrainType.Rectangle]:
                'Create transparent rectangle',
              [TransparentTerrainType.Global]: 'Create transparent globe',
            },
            title: {
              [TransparentTerrainType.Box]: 'Temporary box terrain',
              [TransparentTerrainType.Rectangle]: 'Temporary rectangle terrain',
              [TransparentTerrainType.Global]: 'Temporary global terrain',
            },
          },
          category: {
            zoomTo: 'Zoom to item extent',
          },
          settings: {
            modify: 'Modify',
            geometry: 'Geometry',
            length: 'Length',
            width: 'Width',
            depth: 'Depth',
            position: 'Position',
            box: {
              edit: 'Edit box',
              translate: 'Translate box',
              scale: 'Scale box',
              showTexture: 'Show texture',
              hint: 'Click on box to release and move.',
            },
            global: {
              camera: 'Move camera under terrain',
              opacity: 'Opacity',
              nearFar: 'Near/Far Scalar',
              distanceOpacity: 'Alpha, scaled depending on distance',
              near: 'Near',
              nearOpacity: 'Near Opacity',
              far: 'Far',
              farOpacity: 'Far Opacity',
            },
            rectangle: {
              extent: {
                remove: 'Remove extent',
              },
              hint: 'Click in map to set the position of the rectangle. Move mouse to inspect further.',
            },
          },
        },
      },
      de: {
        transparentTerrain: {
          header: {
            title: 'Transparenter Geländemodus',
          },
          create: {
            tooltip: {
              [TransparentTerrainType.Box]: 'Geländeaushub erstellen',
              [TransparentTerrainType.Rectangle]:
                'Transparentes Rechteck erstellen',
              [TransparentTerrainType.Global]: 'Globus transparent stellen ',
            },
            title: {
              [TransparentTerrainType.Box]: 'Temporäres Box-Gelände',
              [TransparentTerrainType.Rectangle]: 'Temporäres Rechteck-Gelände',
              [TransparentTerrainType.Global]: 'Temporäres globale Gelände',
            },
          },
          category: {
            zoomTo: 'Auf Elementausdehnung zoomen',
          },
          settings: {
            modify: 'Editieren',
            geometry: 'Geometrie',
            length: 'Länge',
            width: 'Breite',
            depth: 'Tiefe',
            position: 'Position',
            box: {
              edit: 'Box editieren',
              translate: 'Box verschieben',
              scale: 'Box skalieren',
              showTexture: 'Textur anzeigen',
              hint: 'Klicken Sie auf die Box um diese zu aktivieren und verschieben.',
            },
            global: {
              camera: 'Kamera unter Gelände bewegen',
              opacity: 'Deckkraft',
              nearFar: 'Nah/Fern Skalierung',
              distanceOpacity: 'Transparenz skaliert abhängig vom Abstand',
              near: 'Nah ',
              nearOpacity: 'Deckkraft nah',
              far: 'Fern',
              farOpacity: 'Deckkraft fern',
            },
            rectangle: {
              extent: {
                remove: 'Ausdehnung entfernen',
              },
              hint: 'Klicken Sie in die Karte um die Position des Rechtecks festzulegen. Bewegen Sie die Maus um das Rechteck weiter zu zeichnen.',
            },
          },
        },
      },
    },
    destroy(): void {
      destroyed = true;
      destroy();
    },
  };
}
