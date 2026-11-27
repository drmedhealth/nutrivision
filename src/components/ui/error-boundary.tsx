"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  /** Rendered when a descendant throws. Receives a reset callback. */
  fallback: (props: { error: Error; reset: () => void }) => ReactNode;
  children: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface State {
  error: Error | null;
}

/** Contains rendering errors (e.g. a WebGL failure) to one region of the page. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[NutriVision] UI error:", error, info.componentStack);
    this.props.onError?.(error, info);
  }

  reset = () => this.setState({ error: null });

  override render() {
    if (this.state.error)
      return this.props.fallback({ error: this.state.error, reset: this.reset });
    return this.props.children;
  }
}
