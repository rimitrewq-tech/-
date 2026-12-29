import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="h-[100dvh] w-full bg-[#070a0f] text-[#e2e8f0] flex flex-col items-center justify-center p-6 text-center">
          <h1 className="font-display text-2xl font-bold text-[#F43F5E]">霜陨剑契 · 渲染中断</h1>
          <p className="mt-2 max-w-md text-sm text-[#9eb4cc]">
            界面加载时出现异常，请点击下方按钮重新加载。
          </p>
          <pre className="mt-3 max-w-lg overflow-auto bg-[#0f1623] border border-[#2a384e] px-3 py-2 text-left text-xs text-[#FDA4AF]">
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-5 py-2 bg-[#D4AF6A] hover:bg-[#e3be79] text-[#090d14] font-bold text-sm cursor-pointer"
          >
            重新加载游戏
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
