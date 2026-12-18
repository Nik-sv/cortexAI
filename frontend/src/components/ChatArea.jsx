import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Nav from "./Nav";
import MessageList from "./MessageList";
import ChatInput from "./ChatInput";
import getMessages from "../features/getMessages";
import { setArtifacts, setMessages } from "../redux/messageSlice";

export default function ChatArea({
  sidebarCollapsed,
  onToggleSidebar,
  darkMode,
  onToggleDarkMode,
  onOpenAdmin,
}) {
  const { selectedConversation } = useSelector((state) => state.conversation);
  const dispatch = useDispatch();
  const [selectedAgent, setSelectedAgent] = useState("Auto");
  const [promptValue, setPromptValue] = useState("");

  useEffect(() => {
    const getMesg = async () => {
      if (!selectedConversation) return;
      if (selectedConversation.title === "New Chat") return;
      const data = await getMessages(selectedConversation?._id);
      if (Array.isArray(data)) {
        dispatch(setMessages(data));
        const latestArtifactMessage = [...data]
          .reverse()
          .find((msg) => msg.artifacts && msg.artifacts.length > 0);
        dispatch(setArtifacts(latestArtifactMessage?.artifacts || []));
      }
    };
    getMesg();
  }, [selectedConversation, dispatch]);

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-alabaster text-ink-primary h-screen">
      <Nav
        selectedAgent={selectedAgent}
        onSelectAgent={setSelectedAgent}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={onToggleSidebar}
        darkMode={darkMode}
        onToggleDarkMode={onToggleDarkMode}
        onOpenAdmin={onOpenAdmin}
      />
      <MessageList onPickStarter={(prompt) => setPromptValue(prompt)} />
      <ChatInput
        selectedAgent={selectedAgent}
        onSelectAgent={setSelectedAgent}
        value={promptValue}
        onChangeValue={setPromptValue}
      />
    </div>
  );
}
