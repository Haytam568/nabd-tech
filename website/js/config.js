/**
 * ضع قيم مشروع Firebase هنا من:
 * Firebase Console → Project settings → Your apps → SDK setup
 *
 * فعّل أيضاً:
 * Authentication → Google + Anonymous
 * Firestore Database
 * Storage
 * ثم انسخ قواعد firestore.rules و storage.rules إلى الكونسول
 */
export const firebaseConfig = {
  apiKey: "AIzaSyAoi5Ju4tcLRJ_ojcC74qpsyaEbRoAqREI",
  authDomain: "nabd-tech-10e5b.firebaseapp.com",
  projectId: "nabd-tech-10e5b",
  storageBucket: "nabd-tech-10e5b.firebasestorage.app",
  messagingSenderId: "289416117406",
  appId: "1:289416117406:web:4b9a520771eac6c998d2cf",
  measurementId: "G-ZFE12SVR0H"
};

export const ADMIN_EMAIL = "achouri282@gmail.com";
export const USE_FIREBASE = true;

export function isFirebaseConfigured() {
  return USE_FIREBASE && Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.apiKey !== "YOUR_API_KEY" &&
      firebaseConfig.projectId &&
      firebaseConfig.projectId !== "YOUR_PROJECT_ID"
  );
}
