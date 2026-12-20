import React from 'react';
import { formatDate } from '../../types';

interface Props {
  children: React.ReactNode;
  label?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Непредвиденная ошибка интерфейса',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error(`[ErrorBoundary${this.props.label ? `: ${this.props.label}` : ''}]`, error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  handleReload = () => {
    window.location.reload();
  };

  handleExportBackup = () => {
    try {
      const disciplinesRaw = localStorage.getItem('focusmoon_disciplines');
      const statsRaw = localStorage.getItem('focusmoon_stats');
      const inboxRaw = localStorage.getItem('focusmoon_inbox');

      let inbox: any = [];
      if (inboxRaw) {
        inbox = inboxRaw.startsWith('ENC:') ? inboxRaw : JSON.parse(inboxRaw);
      }

      const data = JSON.stringify({
        disciplines: JSON.parse(disciplinesRaw || '[]'),
        stats: JSON.parse(statsRaw || '{}'),
        inbox,
      });

      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `focusmoon_backup_${formatDate(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Emergency backup export failed:', e);
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[300px] w-full flex items-center justify-center p-6">
        <div className="bg-theme-card border border-theme-border rounded-3xl p-8 max-w-md w-full shadow-2xl text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
            <span className="material-symbols-outlined text-3xl">error</span>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-theme-text">
              {this.props.label ? `Ошибка в разделе «${this.props.label}»` : 'Что-то пошло не так'}
            </h2>
            <p className="text-xs text-theme-muted font-mono break-words opacity-80">
              {this.state.errorMessage}
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              onClick={this.handleReset}
              className="w-full py-3 px-4 rounded-xl bg-theme-accent text-text-on-accent font-bold text-sm hover:opacity-90 transition-opacity"
            >
              Попробовать снова
            </button>
            <button
              onClick={this.handleReload}
              className="w-full py-3 px-4 rounded-xl bg-theme-bg border border-theme-border text-theme-text font-medium text-sm hover:border-theme-accent/50 transition-colors"
            >
              Перезагрузить
            </button>
            <button
              onClick={this.handleExportBackup}
              className="w-full py-2.5 px-4 rounded-xl text-theme-muted hover:text-theme-accent font-medium text-xs transition-colors"
            >
              Скачать бэкап (JSON)
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
