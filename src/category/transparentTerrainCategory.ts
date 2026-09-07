import type { ExtentOptions } from '@vcmap/core';
import { Category, CesiumMap, Extent, Viewpoint } from '@vcmap/core';
import type {
  CollectionComponentClass,
  CollectionComponentListItem,
} from '@vcmap/ui';
import { createSupportedMapMappingFunction, VcsUiApp } from '@vcmap/ui';
import { isEmpty } from 'ol/extent';
import { v4 as uuidv4 } from 'uuid';
import { name as packageName } from '../../package.json';
import type TerrainMode from '../mode/terrainMode.js';
import type {
  TerrainModeOptions,
  TransparentTerrainType,
} from '../mode/terrainMode.js';
import BoxTerrainMode from '../mode/boxTerrainMode.js';
import RectangleTerrainMode from '../mode/rectangleTerrainMode.js';
import { createTerrainMode } from '../transparentTerrainManager.js';

export type TransparentTerrainItem = {
  /** The unique key of the item. Is not changed on rename, the title of the item is the name of its mode. */
  name: string;
  mode: TerrainMode;
};

/**
 * The serialized transparent terrain item, e.g. in a workspace.
 */
type TransparentTerrainItemOptions = {
  name: string;
  /** The name of the mode. Defaults to the name of the item. */
  title?: string;
  type: TransparentTerrainType;
  options?: TerrainModeOptions;
};

class TransparentTerrainCategory extends Category<
  TransparentTerrainItem,
  TransparentTerrainItemOptions
> {
  static get className(): string {
    return 'TransparentTerrainCategory';
  }

  protected _deserializeItem(config: object): Promise<TransparentTerrainItem> {
    const { name, title, type, options } =
      config as Partial<TransparentTerrainItemOptions>;
    // the category outlives the plugin, items must not depend on a manager
    const mode =
      this._app instanceof VcsUiApp && type
        ? createTerrainMode(this._app, type)
        : undefined;
    if (!name || !mode) {
      // the typings require an item, but parseItems skips falsy items with a warning
      return Promise.resolve(null as unknown as TransparentTerrainItem);
    }
    mode.name.value = title ?? name;
    if (options) {
      mode.fromOptions(options);
    }
    mode.isPersistent.value = true;
    return Promise.resolve({ name, mode });
  }

  // eslint-disable-next-line class-methods-use-this
  protected _serializeItem(
    item: TransparentTerrainItem,
  ): TransparentTerrainItemOptions {
    return {
      name: item.name,
      title: item.mode.name.value,
      type: item.mode.type,
      options: item.mode.toOptions(),
    };
  }
}

/**
 * Adds the mode to the category, if it is not part of it yet. A mode without a name is named uniquely for its type.
 */
export function addToCategoryCollection(
  category: Category<TransparentTerrainItem>,
  mode: TerrainMode | undefined,
): void {
  if (mode && ![...category.collection].some((item) => item.mode === mode)) {
    if (!mode.name.value) {
      let modeName;
      let count = 0;
      const sameTypeModeNames = new Set(
        [...category.collection]
          .filter((c) => c.mode.type === mode.type)
          .map((c) => c.mode.name.value),
      );
      do {
        count += 1;
        if (!sameTypeModeNames.has(`${mode.type}-${count}`)) {
          modeName = `${mode.type}-${count}`;
        }
      } while (!modeName);
      mode.name.value = modeName;
    }
    category.collection.add({
      name: uuidv4(),
      mode,
    });
    mode.isPersistent.value = true;
  }
}

function itemMappingFunction(
  item: TransparentTerrainItem,
  c: CollectionComponentClass<TransparentTerrainItem>,
  categoryListItem: CollectionComponentListItem,
  app: VcsUiApp,
): void {
  categoryListItem.title = item.mode.name.value ?? item.name;

  categoryListItem.titleChanged = (newTitle): void => {
    // the key of the item is not changed, as with the default titleChanged of @vcmap/ui
    categoryListItem.title = newTitle;
    item.mode.name.value = newTitle;
  };

  categoryListItem.actions.push({
    name: 'transparentTerrain.category.zoomTo',
    disabled:
      !(item.mode instanceof BoxTerrainMode) &&
      !(item.mode instanceof RectangleTerrainMode),
    async callback(): Promise<void> {
      let options: ExtentOptions;
      if (item.mode instanceof BoxTerrainMode) {
        options = {
          coordinates: [
            item.mode.projectPosition.value.x - item.mode.boxSize.x / 2,
            item.mode.projectPosition.value.y - item.mode.boxSize.y / 2,
            item.mode.projectPosition.value.x + item.mode.boxSize.x / 2,
            item.mode.projectPosition.value.y + item.mode.boxSize.y / 2,
          ],
          projection: item.mode.projection,
        };
      } else if (item.mode instanceof RectangleTerrainMode) {
        options = {
          coordinates: item.mode.getExtent().extent,
          projection: item.mode.getExtent().projection,
        };
      } else {
        return;
      }

      if (options.coordinates && !isEmpty(options.coordinates)) {
        const vp = Viewpoint.createViewpointFromExtent(new Extent(options));
        if (vp) {
          c.selection.value = [categoryListItem];
          vp.animate = true;
          await app.maps.activeMap?.gotoViewpoint(vp);
        }
      }
    },
  });
}

export async function createCategory(
  app: VcsUiApp,
  moduleId: string,
): Promise<{
  category: Category<TransparentTerrainItem>;
  collectionComponent: CollectionComponentClass<TransparentTerrainItem>;
  destroy: () => void;
}> {
  app.categoryClassRegistry.registerClass(
    moduleId,
    TransparentTerrainCategory.className,
    TransparentTerrainCategory,
  );

  const { category, collectionComponent } =
    await app.categoryManager.requestCategory<TransparentTerrainItem>(
      {
        type: TransparentTerrainCategory.className,
        name: 'Transparent Terrain Category',
        title: 'transparentTerrain.header.title',
        featureProperty: undefined,
      },
      packageName,
      {
        selectable: true,
        overflowCount: 3,
        renamable: true,
        removable: true,
      },
    );

  app.categoryManager.addMappingFunction<TransparentTerrainItem>(
    () => true,
    (item, c, categoryListItem) => {
      itemMappingFunction(item, c, categoryListItem, app);
    },
    packageName,
    [category.name],
  );

  collectionComponent.addItemMapping({
    mappingFunction: createSupportedMapMappingFunction(
      [CesiumMap.className],
      app.maps,
    ),
    owner: packageName,
  });

  return {
    category,
    collectionComponent,
    destroy(): void {
      app.categoryManager.removeOwner(packageName);
      app.categoryClassRegistry.unregisterClass(
        moduleId,
        TransparentTerrainCategory.className,
      );
    },
  };
}
