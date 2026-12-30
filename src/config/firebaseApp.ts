import { initializeApp } from "firebase/app";
import { careerFlowFirebase } from "./firebase-project";

function configuredValue(value?: string) {
  const text = value?.trim();
  return text && !/^your-/i.test(text) ? text : undefined;
}

const apiKey = configuredValue(import.meta.env.VITE_FIREBASE_API_KEY);
const projectId = configuredValue(import.meta.env.VITE_FIREBASE_PROJECT_ID);
const configuration = apiKey && projectId ? {
  apiKey,
  projectId,
  authDomain: configuredValue(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN) ?? `${projectId}.firebaseapp.com`,
  storageBucket: configuredValue(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: configuredValue(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId: configuredValue(import.meta.env.VITE_FIREBASE_APP_ID),
  measurementId: configuredValue(import.meta.env.VITE_FIREBASE_MEASUREMENT_ID),
} : careerFlowFirebase;

export const app = initializeApp(configuration);
