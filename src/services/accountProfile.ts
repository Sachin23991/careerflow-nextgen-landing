import type { User } from "firebase/auth";
import { doc, runTransaction } from "firebase/firestore";
import { db } from "../firebase";

export function ensureUserProfile(user: User, name?: string) {
  const profile = doc(db, "users", user.uid);
  return runTransaction(db, async (transaction) => {
    if (!(await transaction.get(profile)).exists()) {
      transaction.set(profile, { email: user.email, displayName: name ?? user.displayName ?? "", quizCompleted: false });
    }
  });
}
