import { db } from "./client";
import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  increment,
} from "firebase/firestore";

export interface SupportThread {
  id: string;
  customerUid: string;
  customerName: string;
  customerEmail: string;
  lastMessage: string;
  lastSenderRole: "customer" | "staff";
  lastSenderName: string;
  unreadByStaff: number;
  unreadByCustomer: number;
  status: "open" | "resolved";
  createdAt: string;
  updatedAt: string;
}

export interface SupportMessage {
  id: string;
  threadId: string;
  senderUid: string;
  senderName: string;
  senderRole: "customer" | "staff";
  text: string;
  createdAt: string;
}

export function subscribeToThreadMessages(
  threadId: string,
  callback: (messages: SupportMessage[]) => void,
  onError?: (err: any) => void
): () => void {
  if (!threadId) return () => {};
  const q = query(
    collection(db, "support_threads", threadId, "messages"),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(
    q,
    (snap) => {
      const msgs: SupportMessage[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          threadId,
          senderUid: data.senderUid || "",
          senderName: data.senderName || "User",
          senderRole: data.senderRole === "staff" ? "staff" : "customer",
          text: data.text || "",
          createdAt: data.createdAt || new Date().toISOString(),
        };
      });
      callback(msgs);
    },
    (err) => {
      console.warn("Thread messages listener error:", err);
      if (onError) onError(err);
    }
  );
}

export function subscribeToAllSupportThreads(
  callback: (threads: SupportThread[]) => void,
  onError?: (err: any) => void
): () => void {
  const q = query(collection(db, "support_threads"), orderBy("updatedAt", "desc"));
  return onSnapshot(
    q,
    (snap) => {
      const threads: SupportThread[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          customerUid: data.customerUid || d.id,
          customerName: data.customerName || "Customer",
          customerEmail: data.customerEmail || "",
          lastMessage: data.lastMessage || "",
          lastSenderRole: data.lastSenderRole === "staff" ? "staff" : "customer",
          lastSenderName: data.lastSenderName || "",
          unreadByStaff: Number(data.unreadByStaff) || 0,
          unreadByCustomer: Number(data.unreadByCustomer) || 0,
          status: data.status === "resolved" ? "resolved" : "open",
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        };
      });
      callback(threads);
    },
    (err) => {
      console.warn("Support threads listener error:", err);
      if (onError) onError(err);
    }
  );
}

export async function sendCustomerSupportMessage(params: {
  customerUid: string;
  customerName: string;
  customerEmail: string;
  text: string;
}): Promise<void> {
  const trimmed = params.text.trim();
  if (!trimmed || !params.customerUid) return;

  const now = new Date().toISOString();
  const threadRef = doc(db, "support_threads", params.customerUid);

  await setDoc(
    threadRef,
    {
      id: params.customerUid,
      customerUid: params.customerUid,
      customerName: params.customerName || "Customer",
      customerEmail: params.customerEmail || "",
      lastMessage: trimmed,
      lastSenderRole: "customer",
      lastSenderName: params.customerName || "Customer",
      unreadByStaff: increment(1),
      unreadByCustomer: 0,
      status: "open",
      updatedAt: now,
    },
    { merge: true }
  );

  await addDoc(collection(db, "support_threads", params.customerUid, "messages"), {
    threadId: params.customerUid,
    senderUid: params.customerUid,
    senderName: params.customerName || "Customer",
    senderRole: "customer",
    text: trimmed,
    createdAt: now,
  });
}

export async function sendStaffSupportReply(params: {
  threadId: string;
  senderUid: string;
  senderName: string;
  text: string;
}): Promise<void> {
  const trimmed = params.text.trim();
  if (!trimmed || !params.threadId) return;

  const now = new Date().toISOString();
  const threadRef = doc(db, "support_threads", params.threadId);

  await setDoc(
    threadRef,
    {
      lastMessage: trimmed,
      lastSenderRole: "staff",
      lastSenderName: params.senderName || "OSVID Support",
      unreadByStaff: 0,
      unreadByCustomer: increment(1),
      status: "open",
      updatedAt: now,
    },
    { merge: true }
  );

  await addDoc(collection(db, "support_threads", params.threadId, "messages"), {
    threadId: params.threadId,
    senderUid: params.senderUid,
    senderName: params.senderName || "OSVID Support",
    senderRole: "staff",
    text: trimmed,
    createdAt: now,
  });
}

export async function markThreadReadByStaff(threadId: string): Promise<void> {
  if (!threadId) return;
  try {
    await updateDoc(doc(db, "support_threads", threadId), { unreadByStaff: 0 });
  } catch {}
}

export async function markThreadReadByCustomer(threadId: string): Promise<void> {
  if (!threadId) return;
  try {
    await updateDoc(doc(db, "support_threads", threadId), { unreadByCustomer: 0 });
  } catch {}
}
