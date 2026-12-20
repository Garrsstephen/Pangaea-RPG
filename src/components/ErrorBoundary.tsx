import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from '@/src/components/LucideIcons';

interface FirestoreErrorInfo {
  error: string;
  operationType: string;
  path?: string | null;
}

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  firestoreError: FirestoreErrorInfo | null;
}

function tryParseFirestoreError(message: string): FirestoreErrorInfo | null {
  try {
    const parsed = JSON.parse(message) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed === 'object' && 'operationType' in parsed && 'error' in parsed) {
      return parsed as FirestoreErrorInfo;
    }
  } catch {
    // Not JSON-encoded FirestoreErrorInfo
  }
  return null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
    firestoreError: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const message = error?.message || 'An unexpected application error occurred.';
    return {
      hasError: true,
      errorMessage: message,
      firestoreError: tryParseFirestoreError(message),
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleDismiss = () => {
    this.setState({
      hasError: false,
      errorMessage: '',
      firestoreError: null,
    });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const fsErr = this.state.firestoreError;
    const isPermissionError =
      fsErr?.error?.toLowerCase().includes('permission') ||
      fsErr?.error?.toLowerCase().includes('insufficient');

    return (
      <div className="fixed inset-0 z-[100] bg-[#090C12] text-[#E6E8EE] flex items-center justify-center p-4 stone-masonry-bg">
        <div className="w-full max-w-md rpg-frame-bronze rounded-xl p-6 space-y-4 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-950/70 border border-red-500/40 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h1 className="text-base font-display font-bold text-[#F6E2B3]">
                {isPermissionError ? 'Cloud Save Authorization Issue' : 'Chronicle Interrupted'}
              </h1>
              <p className="text-xs text-[#9AA4B2]">
                {fsErr
                  ? `Operation: ${fsErr.operationType.toUpperCase()} (${fsErr.path ?? 'unknown path'})`
                  : 'Your local save slots remain protected.'}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-[#0D111A] border border-white/10 p-3 text-xs font-mono text-[#CBD5E1] break-words max-h-40 overflow-y-auto">
            {fsErr ? fsErr.error : this.state.errorMessage}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={this.handleDismiss}
              className="min-h-[44px] px-3 rounded-lg rpg-btn-stone text-xs font-semibold text-[#C8D0DC] cursor-pointer"
            >
              Continue Offline
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] px-3 rounded-lg rpg-btn-bronze text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Game
            </button>
          </div>
        </div>
      </div>
    );
  }
}
