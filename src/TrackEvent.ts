import { getAnalytics, logEvent } from "firebase/analytics";
import { firebaseApp } from "./firebase";

export function RecordEvent(
  eventName: string,
  eventBody: { [parameterName: string]: string }
) {
  try {
    const analytics = getAnalytics(firebaseApp);
    logEvent(analytics, eventName, {
      app_name: "Longwave",
      screen_name: "index",
      ...eventBody,
    });
  } catch {
    // Analytics is unavailable (for example in tests or unsupported browsers).
  }
}
