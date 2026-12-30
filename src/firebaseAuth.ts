import { getAuth } from "firebase/auth";
import { app } from "./config/firebaseApp";

export const auth = getAuth(app);
