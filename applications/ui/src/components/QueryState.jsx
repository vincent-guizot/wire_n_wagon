import React from 'react';
import { getUserErrorMessage } from '../lib/error-messages.js';

export default function QueryState({ loading, error, empty, emptyMessage = 'No records found.', onRetry, children }) {
  if (loading) {
    return (
      <div className="py-10 text-center text-sm font-mono text-stone-600">
        Loading telegraph dispatch records...
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-4 rounded border border-red-300 bg-red-50 text-red-900 text-sm flex items-center justify-between gap-4">
        <span>{getUserErrorMessage(error)}</span>
        {onRetry && (
          <button type="button" onClick={onRetry} className="px-3 py-1 rounded bg-red-800 text-white text-xs font-mono cursor-pointer">
            Retry
          </button>
        )}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="py-10 text-center text-sm font-serif italic text-stone-500">
        {emptyMessage}
      </div>
    );
  }
  return children;
}
