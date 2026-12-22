import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import logoSrc from "@/assets/Colored_white.png";
import { BRAND } from "@/lib/constants";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("[ErrorBoundary caught an error]:", error, errorInfo);
    this.setState({ error, errorInfo });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    window.location.href = "/";
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F2] text-[#3D0C15] flex flex-col justify-between font-['Inter']">
          {/* Header */}
          <header className="w-full bg-[#3D0C15] py-4 px-6 shadow-sm flex items-center justify-between">
            <a href="/" className="flex items-center">
              <img src={logoSrc} alt={BRAND.name} className="h-7 md:h-8 w-auto" />
            </a>
          </header>

          {/* Main Error Box */}
          <main className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-[#C4933A]/20 text-center">
              <div className="w-16 h-16 bg-[#3D0C15]/10 text-[#3D0C15] rounded-full flex items-center justify-center mx-auto mb-5">
                <AlertTriangle className="w-8 h-8 text-[#3D0C15]" />
              </div>

              <h1 className="font-display text-2xl md:text-3xl font-bold mb-2 text-[#3D0C15]">
                Something went wrong
              </h1>

              <p className="text-sm text-[#3D0C15]/75 mb-4 leading-relaxed">
                An unexpected error occurred while loading this page. Don't worry, your data is safe.
              </p>

              {this.state.error && (
                <div className="text-left bg-red-50 border border-red-200 rounded-xl p-3 mb-6 overflow-auto max-h-60 text-xs font-mono text-red-800">
                  <p className="font-bold text-sm mb-1 text-red-900">{this.state.error.toString()}</p>
                  {this.state.error.stack && (
                    <pre className="text-[10px] text-red-700 whitespace-pre-wrap leading-tight">{this.state.error.stack}</pre>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-4">
                <button
                  onClick={this.handleReset}
                  className="h-11 px-6 rounded-xl bg-[#3D0C15] hover:bg-[#2A060B] text-[#FAF7F2] font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition shadow-md cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" /> Try Again
                </button>
                <button
                  onClick={this.handleGoHome}
                  className="h-11 px-6 rounded-xl border border-[#3D0C15]/30 hover:bg-[#3D0C15]/5 text-[#3D0C15] font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Home className="w-4 h-4" /> Go to Home
                </button>
              </div>
            </div>
          </main>

          {/* Footer */}
          <footer className="py-4 text-center text-xs text-[#3D0C15]/50 border-t border-[#3D0C15]/10">
            © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
          </footer>
        </div>
      );
    }

    return this.props.children;
  }
}

// Dev test component that deliberately crashes to demonstrate Error Boundary
export function ErrorTestPage() {
  const [shouldCrash, setShouldCrash] = React.useState(false);

  if (shouldCrash) {
    throw new Error("Deliberate Test Error: Error Boundary is working successfully! 🚀");
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6 text-center">
      <div className="max-w-md bg-white p-8 rounded-3xl shadow-lg border border-[#C4933A]/30">
        <h1 className="text-2xl font-bold text-[#3D0C15] mb-3">Error Boundary Test Page</h1>
        <p className="text-sm text-gray-600 mb-6">
          Click the button below to intentionally trigger a simulated React rendering crash.
        </p>
        <button
          onClick={() => setShouldCrash(true)}
          className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md cursor-pointer transition"
        >
          💥 Trigger Test Crash
        </button>
      </div>
    </div>
  );
}
