import { Capacitor } from '@capacitor/core';

const BASE_URL = Capacitor.isNativePlatform()
  ? (import.meta.env.VITE_API_URL as string | undefined) ?? ''
  : '';

export const API_URL = `${BASE_URL}/api`;
