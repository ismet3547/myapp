"use client";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const browserSnapshot = () => true;
const serverSnapshot = () => false;

// Inputs backed by browser state become editable as soon as React has attached their handlers.
export function useInteractive() {
  return useSyncExternalStore(subscribe, browserSnapshot, serverSnapshot);
}
