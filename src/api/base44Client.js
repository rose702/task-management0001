import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';

const { appId, serverUrl, token, functionsVersion } = appParams;

// appBaseUrl: origin that serves the hosted /login page. Without it the SDK
// defaults to "" and redirectToLogin() navigates to same-origin /login —
// blank in local dev (no such SPA route). VITE_BASE44_APP_BASE_URL is set in
// .env.local for local dev; in the cloud sandbox it is injected by the platform.
const appBaseUrl = import.meta.env.VITE_BASE44_APP_BASE_URL || '';

//Create a client with authentication required
export const base44 = createClient({
  appId,
  serverUrl,
  token,
  functionsVersion,
  appBaseUrl,
  requiresAuth: false
});
