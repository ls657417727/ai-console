import { useSearchParams } from "react-router-dom";
import ChatContainer from "./components/chat-container";
import { useHomeChat } from "./hooks/use-home-chat";
import { useEffect } from "react";

export default function HomePage() {
  const [searchParams] = useSearchParams();
  const chat = useHomeChat({
    conversationId: searchParams.get("conversationId"),
  });
  return (
    <div className="flex h-svh min-h-screen flex-col">
      <ChatContainer chat={chat} />
    </div>
  );
}
