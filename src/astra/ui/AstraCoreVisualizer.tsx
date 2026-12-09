/**
 * ASTRA v2 — Central Living Intelligence Core Visualizer
 * 
 * Renders Astra's signature 3D reactive particle intelligence sphere.
 * Reacts continuously to user voice audio frequencies, AI state transitions, and pointer interaction.
 */

import React from "react";
import { AstraState, AstraAudioFrequencyData } from "../types";
import { AstraParticleSphere } from "./AstraParticleSphere";

interface AstraCoreVisualizerProps {
  state: AstraState;
  volume?: number; // 0 to 1
  frequencyBands?: AstraAudioFrequencyData;
  size?: "sm" | "md" | "lg" | "xl" | "full";
  className?: string;
  reducedMotion?: boolean;
  onClick?: () => void;
}

export const AstraCoreVisualizer: React.FC<AstraCoreVisualizerProps> = ({
  state,
  volume = 0,
  frequencyBands,
  size = "md",
  className = "",
  reducedMotion = false,
  onClick,
}) => {
  return (
    <div
      id={`astra-core-visualizer-${size}`}
      onClick={onClick}
      className={`relative inline-flex items-center justify-center ${className}`}
    >
      <AstraParticleSphere
        state={state}
        volume={volume}
        frequencyBands={frequencyBands}
        size={size}
        reducedMotion={reducedMotion}
        interactive={true}
      />
    </div>
  );
};
