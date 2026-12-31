/**
 * The single pending work of the component (AA-06): one debounce timer, one request and the
 * session token. Starting or cancelling always discards whatever was pending.
 */
import { useState } from 'react';
import { createSessionToken } from '../../core/session';

export interface RequestSlot {
  cancel(): void;
  schedule(task: () => void, delay: number): void;
  /** Cancels the previous request and returns the signal of the new one. */
  start(): AbortSignal;
  /** Token of the current billing session, created on first use. */
  token(): string;
  endSession(): void;
}

function createSlot(): RequestSlot {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let token: string | undefined;

  const cancel = () => {
    clearTimeout(timer);
    controller?.abort();
    controller = undefined;
  };

  return {
    cancel,
    schedule(task, delay) {
      cancel();
      timer = setTimeout(task, delay);
    },
    start() {
      cancel();
      controller = new AbortController();
      return controller.signal;
    },
    token: () => (token ??= createSessionToken()),
    endSession() {
      token = undefined;
    },
  };
}

export function useRequestSlot(): RequestSlot {
  return useState(createSlot)[0];
}
