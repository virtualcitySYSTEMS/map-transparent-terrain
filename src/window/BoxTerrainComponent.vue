<template>
  <v-sheet class="pa-0">
    <VcsHelp text="transparentTerrain.settings.box.hint" />
    <div class="px-1">
      <v-row no-gutters>
        <VcsLabel> {{ $t('transparentTerrain.settings.geometry') }} </VcsLabel>
      </v-row>
      <v-row no-gutters class="gc-1">
        <v-col v-for="g in Object.keys(localBoxSize)" :key="g">
          <VcsTextField
            v-model.number="localBoxSize[g as keyof typeof localBoxSize]"
            :prefix="$t(geometryPrefixes[g])"
            type="number"
            step="10"
            unit="m"
            hide-spin-buttons
          />
        </v-col>
      </v-row>
    </div>
    <v-divider class="mt-3" />
    <v-row no-gutters class="px-1">
      <VcsLabel> {{ $t('transparentTerrain.settings.position') }} </VcsLabel>
    </v-row>

    <v-row no-gutters class="px-1 gc-1">
      <v-col v-for="p in ['x', 'y']" :key="p">
        <VcsTextField
          v-model.number="boxPosition[p as keyof typeof boxPosition]"
          :prefix="p.toUpperCase()"
          :decimals="2"
          type="number"
          step="10"
          unit="m"
        />
      </v-col>
    </v-row>

    <v-row no-gutters class="px-1 pt-1">
      <VcsCheckbox
        v-model="showTexture"
        :label="$t('transparentTerrain.settings.box.showTexture')"
      />
    </v-row>
  </v-sheet>
</template>

<script lang="ts">
  import { VcsCheckbox, VcsHelp, VcsLabel, VcsTextField } from '@vcmap/ui';
  import { Cartesian3 } from '@vcmap-cesium/engine';
  import { VRow, VCol, VSheet, VDivider } from 'vuetify/components';
  import { defineComponent, inject, reactive, shallowRef, watch } from 'vue';
  import type TransparentTerrainManager from '../transparentTerrainManager.js';
  import BoxTerrainMode from '../mode/boxTerrainMode.js';

  const geometryPrefixes: Record<string, string> = {
    x: 'transparentTerrain.settings.length',
    y: 'transparentTerrain.settings.width',
    z: 'transparentTerrain.settings.depth',
  };

  export default defineComponent({
    name: 'BoxTerrainComponent',
    components: {
      VCol,
      VDivider,
      VRow,
      VSheet,
      VcsCheckbox,
      VcsHelp,
      VcsLabel,
      VcsTextField,
    },
    setup() {
      const manager = inject<TransparentTerrainManager>('manager')!;
      const currentMode = manager.currentMode.value;
      if (!(currentMode instanceof BoxTerrainMode)) {
        throw new Error('Expected current mode to be a BoxTerrainMode');
      }
      const { projectPosition } = currentMode;
      const boxPosition = reactive(projectPosition.value.clone());
      const localBoxSize = reactive(currentMode.boxSize.clone());
      const showTexture = shallowRef(currentMode.showTexture);

      if (currentMode) {
        watch(projectPosition, () => {
          Cartesian3.clone(projectPosition.value, boxPosition);
        });
        watch(boxPosition, () => {
          if (
            Number.isFinite(boxPosition.x) &&
            Number.isFinite(boxPosition.y) &&
            Number.isFinite(boxPosition.z)
          ) {
            currentMode.updateBox(localBoxSize, boxPosition, showTexture.value);
          }
        });
        watch(localBoxSize, () => {
          if (
            Number.isFinite(localBoxSize.x) &&
            Number.isFinite(localBoxSize.y) &&
            Number.isFinite(localBoxSize.z) &&
            localBoxSize.x > 0 &&
            localBoxSize.y > 0
          ) {
            currentMode.updateBox(localBoxSize, boxPosition, showTexture.value);
          }
        });
        watch(showTexture, () => {
          currentMode.updateBox(localBoxSize, boxPosition, showTexture.value);
        });
      }

      return {
        geometryPrefixes,
        localBoxSize,
        boxPosition,
        showTexture,
      };
    },
  });
</script>

<style lang="scss" scoped>
  :deep(.vcs-text-field input) {
    text-align: right;
  }
</style>
