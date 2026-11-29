import { Capacitor } from '@capacitor/core';
import { Clipboard } from '@capacitor/clipboard';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ThemeMode } from '../types';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function syncNativeStatusBar(theme: ThemeMode): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (theme === 'dark') {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#17130B' });
    } else {
      await StatusBar.setStyle({ style: Style.Light });
      await StatusBar.setBackgroundColor({ color: '#FFF8F2' });
    }
  } catch {
    // Ignore on unsupported webviews
  }
}

export async function triggerHaptic(
  intensity: 'light' | 'medium' = 'light'
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await Haptics.impact({
      style: intensity === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light,
    });
  } catch {
    // Ignore if haptics unavailable
  }
}

export async function nativeCopyText(text: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Clipboard.write({ string: text });
      return;
    } catch {
      // Fallback below
    }
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Clipboard unavailable
  }
}

export async function nativeExportBackup(
  filename: string,
  jsonContent: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({
        title: filename,
        text: jsonContent,
        dialogTitle: "Export Warda's Crunshy Granola Backup",
      });
      return;
    } catch {
      // Fallback to browser download if share cancelled/unsupported
    }
  }
  const blob = new Blob([jsonContent], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
