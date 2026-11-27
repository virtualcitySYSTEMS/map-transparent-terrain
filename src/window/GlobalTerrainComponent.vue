<template>
  <v-sheet>
    <div class="px-1">
      <v-row no-gutters>
        <VcsCheckbox
          v-model="moveCameraUnderTerrain"
          label="transparentTerrain.settings.global.camera"
        />
      </v-row>
      <VcsLabeledSlider
        v-model.number="opacity"
        :disabled="useOpacityByDistance"
        label="transparentTerrain.settings.global.opacity"
        step="1"
        unit="%"
      />
    </div>

    <VcsFormSection
      heading="transparentTerrain.settings.global.nearFar"
      expandable
    >
      <div class="px-1">
        <v-row no-gutters class="pt-1">
          <VcsCheckbox
            v-model="useOpacityByDistance"
            label="transparentTerrain.settings.global.distanceOpacity"
          />
        </v-row>
        <v-row no-gutters>
          <v-col>
            <VcsLabel>
              {{ $t('transparentTerrain.settings.global.near') }}
            </VcsLabel>
          </v-col>
          <v-col>
            <VcsTextField
              v-model.number="opacityByDistance.near"
              :disabled="!useOpacityByDistance"
              type="number"
              unit="m"
              hide-spin-buttons
            />
          </v-col>
        </v-row>
        <VcsLabeledSlider
          v-model.number="opacityByDistance.nearValue"
          :disabled="!useOpacityByDistance"
          label="transparentTerrain.settings.global.nearOpacity"
          step="1"
          unit="%"
        />
        <v-row no-gutters>
          <v-col>
            <VcsLabel>
              {{ $t('transparentTerrain.settings.global.far') }}
            </VcsLabel>
          </v-col>
          <v-col>
            <VcsTextField
              v-model.number="opacityByDistance.far"
              :disabled="!useOpacityByDistance"
              type="number"
              unit="m"
              hide-spin-buttons
            />
          </v-col>
        </v-row>
        <VcsLabeledSlider
          v-model.number="opacityByDistance.farValue"
          :disabled="!useOpacityByDistance"
          label="transparentTerrain.settings.global.farOpacity"
          step="1"
          unit="%"
        />
      </div>
    </VcsFormSection>
  </v-sheet>
</template>

<script lang="ts">
  import {
    VcsCheckbox,
    VcsFormSection,
    VcsLabel,
    VcsLabeledSlider,
    VcsTextField,
  } from '@vcmap/ui';
  import { VRow, VCol, VSheet } from 'vuetify/components';
  import { computed, defineComponent, inject } from 'vue';
  import type TransparentTerrainManager from '../transparentTerrainManager.js';
  import GlobalTerrainMode from '../mode/globalTerrainMode.js';

  export default defineComponent({
    name: 'GlobalTerrainComponent',
    components: {
      VCol,
      VRow,
      VSheet,
      VcsCheckbox,
      VcsFormSection,
      VcsLabel,
      VcsLabeledSlider,
      VcsTextField,
    },
    setup() {
      const manager = inject<TransparentTerrainManager>('manager')!;
      const terrainMode = manager.currentMode.value;
      if (!(terrainMode instanceof GlobalTerrainMode)) {
        throw new Error('Expected current mode to be a GlobalTerrainMode');
      }

      const { collision, opacity, opacityByDistance, useOpacityByDistance } =
        terrainMode;

      const moveCameraUnderTerrain = computed({
        get() {
          return !collision.value;
        },
        set(value) {
          collision.value = !value;
        },
      });

      return {
        moveCameraUnderTerrain,
        opacity,
        opacityByDistance,
        useOpacityByDistance,
      };
    },
  });
</script>

<style lang="scss" scoped>
  :deep(.vcs-text-field input) {
    text-align: right;
  }
</style>
