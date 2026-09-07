<template>
  <VcsWorkspaceWrapper
    :disable-add="isPersistent"
    :disable-new="terrainType === types.Global"
    @add-clicked="addToCategory"
    @new-clicked="createNew"
  >
    <component :is="component" v-if="component" />
  </VcsWorkspaceWrapper>
</template>

<script lang="ts">
  import type { CollectionComponentClass, WindowState } from '@vcmap/ui';
  import { VcsWorkspaceWrapper } from '@vcmap/ui';
  import { inject, computed, defineComponent, watch } from 'vue';
  import type { Category } from '@vcmap/core';
  import GlobalTerrainComponent from './GlobalTerrainComponent.vue';
  import { TransparentTerrainType } from '../mode/terrainMode.js';
  import BoxTerrainComponent from './BoxTerrainComponent.vue';
  import type TransparentTerrainManager from '../transparentTerrainManager.js';
  import type { TransparentTerrainItem } from '../category/transparentTerrainCategory.js';
  import { addToCategoryCollection } from '../category/transparentTerrainCategory.js';
  import RectangleTerrainComponent from './RectangleTerrainComponent.vue';

  export default defineComponent({
    name: 'TerrainWindow',
    components: {
      BoxTerrainComponent,
      RectangleTerrainComponent,
      GlobalTerrainComponent,
      VcsWorkspaceWrapper,
    },
    props: {
      itemName: {
        type: String,
        default: undefined,
      },
    },
    setup(props, { attrs }) {
      const windowState = attrs['window-state'] as WindowState;
      const manager = inject<TransparentTerrainManager>('manager')!;
      const category = inject<Category<TransparentTerrainItem>>('category')!;
      const collectionComponent = inject<
        CollectionComponentClass<TransparentTerrainItem>
      >('collectionComponent')!;
      const openWindow = inject<() => void>('openWindow')!;

      manager.start(
        collectionComponent.collection.getByKey(props.itemName)?.mode,
      );

      const { currentMode } = manager;
      const terrainType = computed(() => currentMode.value?.type);
      const isPersistent = computed(
        () => currentMode.value?.isPersistent.value ?? false,
      );

      watch(
        () => currentMode.value?.name.value,
        () => {
          if (currentMode.value) {
            windowState.headerTitle = currentMode.value.name.value;
          }
        },
      );

      return {
        terrainType,
        isPersistent,
        types: computed(() => TransparentTerrainType),
        component: computed(() => {
          if (!terrainType.value) {
            return undefined;
          }
          if (terrainType.value === TransparentTerrainType.Box) {
            return BoxTerrainComponent;
          } else if (terrainType.value === TransparentTerrainType.Rectangle) {
            return RectangleTerrainComponent;
          }
          return GlobalTerrainComponent;
        }),
        createNew(): void {
          if (terrainType.value) {
            manager.startNew(terrainType.value);
            openWindow();
          }
        },
        addToCategory(): void {
          if (!currentMode.value) {
            return;
          }
          addToCategoryCollection(category, currentMode.value);
          collectionComponent.selection.value =
            collectionComponent.items.value.filter(
              (i) =>
                collectionComponent.collection.getByKey(i.name)?.mode ===
                currentMode.value,
            );
        },
      };
    },
  });
</script>
