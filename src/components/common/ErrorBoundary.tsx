import { Component, type ReactNode } from "react";

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: string; }

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: "" };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center p-4">
          <div className="max-w-md w-full text-center space-y-4">
            <div className="text-4xl">⚠</div>
            <h1 className="text-white font-mono font-bold text-lg">
              SOMETHING WENT WRONG
            </h1>
            <p className="text-zinc-500 font-mono text-xs leading-relaxed">
              {this.state.error || "An unexpected error occurred."}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="bg-[#ff7900] hover:bg-[#e86e00] text-black font-bold font-mono text-xs px-6 py-2.5 rounded-lg transition-all"
            >
              RELOAD PAGE
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}