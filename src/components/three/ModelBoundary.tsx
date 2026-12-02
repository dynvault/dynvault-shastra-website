"use client";

import { Component, Fragment, type ReactNode } from "react";

type ModelBoundaryProps = {
  children: ReactNode;
  onError?: () => void;
  /**
   * Called before the single retry. Loaders cache a failed request (an
   * aborted image or model fetch), so the caller clears those caches here.
   */
  onRetry?: () => void;
};
type ModelBoundaryState = { failed: boolean; attempt: number };

/** Delay before the retry, so a momentary network or decode hiccup can pass. */
const RETRY_DELAY_MS = 800;

/**
 * Contains WebGL/model failures (context loss, decode errors, missing file)
 * so the static product render remains in place instead of a broken page.
 * A failed load is retried once (an aborted request is the common cause)
 * before falling back for good.
 */
export class ModelBoundary extends Component<ModelBoundaryProps, ModelBoundaryState> {
  state: ModelBoundaryState = { failed: false, attempt: 0 };
  private retryTimer: number | undefined;

  static getDerivedStateFromError(): Partial<ModelBoundaryState> {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    if (this.state.attempt === 0) {
      this.retryTimer = window.setTimeout(() => {
        this.props.onRetry?.();
        this.setState({ failed: false, attempt: 1 });
      }, RETRY_DELAY_MS);
      return;
    }
    console.warn("SHASTRA 3D tracker unavailable, showing static render instead.", error);
    this.props.onError?.();
  }

  componentWillUnmount() {
    window.clearTimeout(this.retryTimer);
  }

  render() {
    // The key remounts the 3D subtree for the retry.
    return this.state.failed ? null : <Fragment key={this.state.attempt}>{this.props.children}</Fragment>;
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
