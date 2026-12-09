import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error caught by ErrorBoundary:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-slate-900/90 border border-red-500/30 rounded-xl text-slate-200 backdrop-blur-md shadow-xl my-2">
          <div className="flex items-center gap-3 text-red-400 mb-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h3 className="font-semibold text-base">
              {this.props.fallbackTitle || "Module Interrupted"}
            </h3>
          </div>
          <p className="text-xs text-slate-400 mb-4 font-mono leading-relaxed">
            {this.state.error?.message || "An unexpected rendering fault occurred in this sub-system."}
          </p>
          <button
            onClick={this.handleReset}
            className="flex items-center gap-2 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 rounded-lg text-xs font-medium text-red-300 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Module State
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
