import { getFirestore } from "firebase/firestore";
import { app } from "./config/firebaseApp";

export { app };
export { auth } from "./firebaseAuth";
export const db = getFirestore(app);
export default app;
