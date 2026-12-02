import { create } from 'zustand';
import type { IconName } from '@/components/ui/Icon';

export type SheetAction = {
  label: string;
  /** destructive: filled in the danger color. cancel: the plain button at the foot; also what the scrim and Back do. */
  style?: 'default' | 'destructive' | 'cancel';
  icon?: IconName;
  /** Runs after the sheet has closed, so a camera or a picker never opens under it. */
  onPress?: () => void;
};

export type SheetRequest = {
  title: string;
  message?: string;
  actions: SheetAction[];
};

type SheetState = {
  current: (SheetRequest & { id: number }) | null;
};

let nextId = 1;

export const useSheet = create<SheetState>(() => ({ current: null }));

/** Shows a bottom sheet of actions. Rendered by SheetHost in the root layout. */
export function showSheet(request: SheetRequest): void {
  useSheet.setState({ current: { ...request, id: nextId++ } });
}

/** Clears the sheet with this id, if it is still the one shown. */
export function clearSheet(id: number): void {
  if (useSheet.getState().current?.id === id) useSheet.setState({ current: null });
}
