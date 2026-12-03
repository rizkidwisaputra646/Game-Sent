import type { ChatConversation, ChatMessage } from "@/lib/chat/types";

const DB_NAME = "gamesent-local-db";
const DB_VERSION = 3;
const STORE_CHAT = "chat_conversations";
const CHAT_ID = "gamesent-assistant";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB tidak tersedia di browser ini."));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_CHAT)) {
        db.createObjectStore(STORE_CHAT, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Gagal membuka IndexedDB."));
  });
}

export async function loadChatConversation(): Promise<ChatConversation | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CHAT, "readonly");
    const req = tx.objectStore(STORE_CHAT).get(CHAT_ID);
    req.onsuccess = () => resolve((req.result as ChatConversation | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error("Gagal memuat percakapan."));
    tx.oncomplete = () => db.close();
  });
}

export async function saveChatConversation(messages: ChatMessage[]): Promise<void> {
  const db = await openDb();
  const conversation: ChatConversation = {
    id: CHAT_ID,
    messages: messages.slice(-100),
    updatedAt: new Date().toISOString(),
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CHAT, "readwrite");
    tx.objectStore(STORE_CHAT).put(conversation);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Gagal menyimpan percakapan."));
    };
  });
}

export async function clearChatConversation(): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CHAT, "readwrite");
    tx.objectStore(STORE_CHAT).delete(CHAT_ID);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error("Gagal menghapus percakapan."));
    };
  });
}
