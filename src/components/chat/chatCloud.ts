import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc, writeBatch } from "firebase/firestore";
import { db } from "../../firebase";
import type { Message } from "../../types/chat";

function conversation(uid: string, id: string) {
  return doc(db, "users", uid, "sessions", id);
}

export function watchMessages(uid: string, id: string, receive: (messages: Message[]) => void, onError: () => void) {
  return onSnapshot(query(collection(conversation(uid, id), "messages"), orderBy("timestamp")), (snapshot) => {
    receive(snapshot.docs.flatMap((entry) => {
      const data = entry.data({ serverTimestamps: "estimate" });
      if ((data.role !== "user" && data.role !== "assistant") || typeof data.content !== "string") return [];
      return [{
        id: entry.id,
        role: data.role,
        content: data.content,
        timestamp: data.timestamp?.toDate?.() ?? new Date(0),
      }];
    }));
  }, onError);
}

function storedMessage(message: Message) {
  return { role: message.role, content: message.content, timestamp: message.timestamp };
}

export async function storeQuestion(uid: string, id: string, question: Message, start: boolean) {
  const session = conversation(uid, id);
  const batch = writeBatch(db);
  if (start) {
    const title = question.content.length > 40 ? question.content.slice(0, 40) + "…" : question.content;
    batch.set(session, { title, createdAt: serverTimestamp() });
  }
  batch.set(doc(collection(session, "messages"), question.id), storedMessage(question));
  await batch.commit();
}

export function storeReply(uid: string, id: string, reply: Message) {
  return setDoc(doc(collection(conversation(uid, id), "messages"), reply.id), storedMessage(reply));
}
