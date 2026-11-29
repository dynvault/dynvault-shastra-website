"use client";

import { Component, type ReactNode } from "react";

type ModelBoundaryProps = { children: ReactNode; onError?: () => void };
type ModelBoundaryState = { failed: boolean };

/**
 * Contains WebGL/model failures (context loss, decode errors, missing file)
 * so the static product render remains in place instead of a broken page.
 */
export class ModelBoundary extends Component<ModelBoundaryProps, ModelBoundaryState> {
  state: ModelBoundaryState = { failed: false };

  static getDerivedStateFromError(): ModelBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn("SHASTRA 3D tracker unavailable, showing static render instead.", error);
    this.props.onError?.();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** True when the browser can create a WebGL context. */
export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
