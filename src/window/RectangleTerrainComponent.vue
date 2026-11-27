<template>
  <v-sheet>
    <VcsHelp
      v-if="createExtentAction.active"
      text="transparentTerrain.settings.rectangle.hint"
    />
    <VcsFormSection
      v-else
      heading="transparentTerrain.settings.modify"
      :header-actions="actions"
      :action-button-list-overflow-count="5"
    />
    <VcsExtent v-model="localExtent" />
    <v-divider class="mt-2" />
    <GlobalTerrainComponent />
  </v-sheet>
</template>

<script lang="ts">
  import {
    VcsFormSection,
    VcsExtent,
    setupExtentComponentActions,
    NotificationType,
    VcsHelp,
    callSafeAction,
  } from '@vcmap/ui';
  import { VSheet, VDivider } from 'vuetify/components';
  import {
    computed,
    defineComponent,
    inject,
    onMounted,
    onUnmounted,
    ref,
    watch,
  } from 'vue';
  import { Extent, VectorStyleItem } from '@vcmap/core';
  import { ClassificationType } from '@vcmap-cesium/engine';
  import GlobalTerrainComponent from './GlobalTerrainComponent.vue';
  import type TransparentTerrainManager from '../transparentTerrainManager.js';
  import RectangleTerrainMode from '../mode/rectangleTerrainMode.js';

  export default defineComponent({
    name: 'RectangleTerrainComponent',
    components: {
      VcsHelp,
      VcsExtent,
      VcsFormSection,
      GlobalTerrainComponent,
      VSheet,
      VDivider,
    },
    setup() {
      const manager = inject<TransparentTerrainManager>('manager')!;
      const currentMode = manager.currentMode.value;
      if (!(currentMode instanceof RectangleTerrainMode)) {
        throw new Error('Expected current mode to be a RectangleTerrainMode');
      }
      const { isPersistent } = currentMode;
      const localExtent = ref(currentMode.getExtent().toJSON());

      const extent = computed({
        get() {
          return new Extent(localExtent.value);
        },
        set(value) {
          localExtent.value = value.toJSON();
        },
      });

      watch(extent, () => {
        currentMode.updateExtent(extent.value);
      });

      const {
        actions: [
          showExtentAction,
          createExtentAction,
          vertexAction,
          translateAction,
          zoomToExtentAction,
        ],
        destroy,
        layer,
      } = setupExtentComponentActions(manager.app, extent);
      layer.vectorProperties.classificationType = ClassificationType.TERRAIN;
      if (layer.style instanceof VectorStyleItem) {
        layer.style.fillColor = [255, 255, 255, 0];
      }

      if (extent.value.isValid()) {
        layer.activate().catch((e: unknown) => {
          manager.app.notifier.add({
            type: NotificationType.ERROR,
            message: `Failed to activate extent layer: ${(e as Error).message}`,
          });
        });
      }

      onMounted(() => {
        // only start drawing, if no extent was provided (e.g. by state or callback)
        if (!isPersistent.value && !currentMode.extentNotEqual()) {
          callSafeAction(createExtentAction);
        }
      });

      onUnmounted(() => {
        destroy();
      });

      return {
        actions: [
          showExtentAction,
          vertexAction,
          translateAction,
          zoomToExtentAction,
        ],
        isPersistent,
        localExtent,
        createExtentAction,
      };
    },
  });
</script>
<style lang="scss" scoped>
  :deep(.vcs-text-field input) {
    text-align: right;
  }
</style>
