import { Component, type ReactNode } from "react";

type Props = {
  fallback: ReactNode;
  children: ReactNode;
  /** Called when the part throws, to put right what the rest of the page thinks of it. */
  onError?: () => void;
  /** The part gets another try when this changes. */
  retryKey?: unknown;
};

/** Shows `fallback` in place of a part of the page that threw, so one error doesn't take the rest with it. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  componentDidUpdate(prev: Props, was: { failed: boolean }) {
    // not in the update that failed: its key may be the one that broke it
    if (was.failed && this.state.failed && prev.retryKey !== this.props.retryKey) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
