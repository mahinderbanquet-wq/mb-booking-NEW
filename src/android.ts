import { Capacitor, registerPlugin } from '@capacitor/core';
interface DeskNativePlugin {
  print(): Promise<void>;
  googleSignIn(options: {clientId: string}): Promise<{idToken: string}>;
  exportFile(options: {content: string; filename: string; mimeType: string}): Promise<{saved: boolean}>;
}
export const isAndroid = Capacitor.getPlatform() === 'android';
export const DeskNative = registerPlugin<DeskNativePlugin>('DeskNative');
export function printReceipt() {
  if (isAndroid) void DeskNative.print().catch(e => alert(e.message || 'Printing failed'));
  else window.print();
}
