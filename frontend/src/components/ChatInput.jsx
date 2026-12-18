import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  FileText,
  Globe,
  Mic,
  MicOff,
  Paperclip,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import sendMessage from "../features/sendMessage";
import {
  addMessage,
  setArtifacts,
  setIsLoading,
  setMessages,
} from "../redux/messageSlice";
import { createConversation } from "../features/createConversation";
import {
  addConversation,
  setConvTitle,
  setSelectedConversation,
} from "../redux/conversationSlice";
import { updateConversation } from "../features/updateConversation";

export default function ChatInput({
  selectedAgent = "Auto",
  onSelectAgent,
  value = "",
  onChangeValue,
}) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [listening, setListening] = useState(false);

  const { selectedConversation } = useSelector((state) => state.conversation);
  const { isLoading } = useSelector((state) => state.message);

  const recognitionRef = useRef(null);
  const fileRef = useRef(null);
  const textareaRef = useRef(null);
  const dispatch = useDispatch();

  useEffect(() => {
    if (value) {
      textareaRef.current?.focus();
    }
  }, [value]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      onChangeValue?.(transcript);
    };

    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
  }, []);

  const toggleMic = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }
    if (listening) {
      recognitionRef.current.stop();
      setListening(false);
    } else {
      recognitionRef.current.start();
      setListening(true);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if ((!value.trim() && !selectedFile) || isLoading) return;

    const promptText = value.trim();
    dispatch(setIsLoading(true));

    let conversation = selectedConversation;
    if (!conversation) {
      dispatch(setMessages([]));
      const conv = await createConversation();
      if (!conv) {
        dispatch(setIsLoading(false));
        return;
      }
      dispatch(setSelectedConversation(conv));
      dispatch(addConversation(conv));
      conversation = conv;
    }

    if (conversation?.title === "New Chat" && promptText) {
      await updateConversation({ id: conversation._id, title: promptText });
      dispatch(
        setConvTitle({
          conversationId: conversation._id,
          title: promptText.slice(0, 40),
        })
      );
    }

    const formData = new FormData();
    formData.append("prompt", promptText);
    formData.append("conversationId", conversation?._id);
    formData.append("agent", selectedAgent.toLowerCase());
    if (selectedFile) {
      formData.append("file", selectedFile);
    }

    dispatch(addMessage({ role: "user", content: promptText }));
    onChangeValue?.("");

    const data = await sendMessage(formData);
    dispatch(setIsLoading(false));
    setSelectedFile(null);
    if (fileRef.current) fileRef.current.value = "";

    if (!data) {
      dispatch(
        addMessage({
          role: "assistant",
          content:
            "Failed to get a response from the server. Please verify the backend gateway and agent service are running.",
        })
      );
      return;
    }
    dispatch(setArtifacts(data?.artifacts || []));
    dispatch(
      addMessage({
        role: "assistant",
        content: data?.answer,
        images: data?.images,
      })
    );
  };

  const webSearchActive = selectedAgent === "Search";

  return (
    <div className="w-full px-4 sm:px-6 pb-5 pt-2 bg-alabaster shrink-0">
      <div className="w-full max-w-[768px] mx-auto">
        <form
          onSubmit={handleSendMessage}
          className="bg-surface-card border border-border-hairline rounded-2xl p-3.5 shadow-[0_2px_10px_rgba(26,26,26,0.05)] flex flex-col gap-2.5 focus-within:border-deep-teal transition-colors"
        >
          {selectedFile && (
            <div className="inline-flex items-center gap-2.5 self-start rounded-xl border border-border-hairline bg-alabaster px-3 py-2">
              {selectedFile.type === "application/pdf" ? (
                <FileText size={16} className="text-warm-bronze" />
              ) : (
                selectedFile.type.startsWith("image/") && (
                  <img
                    src={URL.createObjectURL(selectedFile)}
                    alt={selectedFile.name}
                    className="h-9 w-9 rounded-lg object-cover"
                  />
                )
              )}
              <div>
                <p className="text-[12px] font-medium text-ink-primary">
                  {selectedFile.name}
                </p>
                <p className="text-[11px] font-mono text-ink-secondary">
                  {Math.max(1, Math.round(selectedFile.size / 1024))} KB
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="text-ink-secondary hover:text-ink-primary cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={2}
            value={value}
            onChange={(e) => onChangeValue?.(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Ask anything, paste code, or attach a document..."
            className="w-full bg-transparent border-0 p-0 text-[15px] leading-6 text-ink-primary placeholder:text-ink-secondary outline-none resize-none scrollbar-calm"
          />

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-hairline">
            <div className="flex items-center gap-1.5">
              <input
                type="file"
                accept=".pdf,image/*"
                hidden
                ref={fileRef}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setSelectedFile(file);
                }}
              />

              <button
                type="button"
                aria-label="Attach file"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle transition-colors cursor-pointer"
              >
                <Paperclip size={17} />
              </button>

              <button
                type="button"
                aria-pressed={webSearchActive}
                onClick={() =>
                  onSelectAgent?.(webSearchActive ? "Auto" : "Search")
                }
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                  webSearchActive
                    ? "bg-deep-teal-container text-on-deep-teal-container border border-deep-teal/25"
                    : "bg-alabaster border border-border-hairline text-ink-secondary hover:text-ink-primary"
                }`}
              >
                <Globe size={14} />
                Web search
              </button>

              <button
                type="button"
                aria-label="Voice input"
                onClick={toggleMic}
                className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors cursor-pointer ${
                  listening
                    ? "bg-danger text-white"
                    : "text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle"
                }`}
              >
                {listening ? <Mic size={16} /> : <MicOff size={16} />}
              </button>

              {selectedAgent !== "Auto" && selectedAgent !== "Search" && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-surface-subtle border border-border-hairline text-[11px] font-medium text-ink-secondary">
                  Mode: {selectedAgent}
                </span>
              )}
            </div>

            <button
              type="submit"
              aria-label="Send message"
              disabled={(!value.trim() && !selectedFile) || isLoading}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-ink-primary text-surface-card hover:opacity-90 disabled:opacity-40 transition-opacity cursor-pointer"
            >
              <ArrowUp size={17} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
