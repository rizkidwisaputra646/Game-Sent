export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  error?: boolean;
}

export interface ChatConversation {
  id: "gamesent-assistant";
  messages: ChatMessage[];
  updatedAt: string;
}
