import { ChatContext as ChatContextType, ChatMessage } from "@/types/chat"
import { SocketEvent } from "@/types/socket"
import {
    ReactNode,
    createContext,
    useContext,
    useEffect,
    useState,
} from "react"
import { toast } from "react-hot-toast"
import { useSocket } from "./SocketContext"

const ChatContext = createContext<ChatContextType | null>(null)

export const useChatRoom = (): ChatContextType => {
    const context = useContext(ChatContext)
    if (!context) {
        throw new Error("useChatRoom must be used within a ChatContextProvider")
    }
    return context
}

function ChatContextProvider({ children }: { children: ReactNode }) {
    const { socket } = useSocket()
    const [messages, setMessages] = useState<ChatMessage[]>([])
    const [isNewMessage, setIsNewMessage] = useState<boolean>(false)
    const [lastScrollHeight, setLastScrollHeight] = useState<number>(0)

    useEffect(() => {
        // Regular 1-to-1 chat messages
        socket.on(
            SocketEvent.RECEIVE_MESSAGE,
            ({ message }: { message: ChatMessage }) => {
                setMessages((messages) => [...messages, message])
                setIsNewMessage(true)
            },
        )

        // Admin broadcast — injected into the same message list but
        // flagged with `isBroadcast` so ChatList can style it as a
        // system notification. A toast ensures users notice the
        // announcement even if the chat panel is closed.
        socket.on(
            SocketEvent.RECEIVE_BROADCAST,
            ({ message }: { message: ChatMessage }) => {
                setMessages((messages) => [
                    ...messages,
                    { ...message, isBroadcast: true },
                ])
                setIsNewMessage(true)
                toast(
                    `${message.username} (admin): ${message.message}`,
                    {
                        icon: "📢",
                        duration: 5000,
                    },
                )
            },
        )

        // Server-side validation / authz failure. Surfaces the reason
        // so the admin UI can react without guessing.
        socket.on(
            SocketEvent.BROADCAST_REJECTED,
            ({ reason }: { reason: string }) => {
                toast.error(reason || "Broadcast rejected")
            },
        )

        return () => {
            socket.off(SocketEvent.RECEIVE_MESSAGE)
            socket.off(SocketEvent.RECEIVE_BROADCAST)
            socket.off(SocketEvent.BROADCAST_REJECTED)
        }
    }, [socket])

    return (
        <ChatContext.Provider
            value={{
                messages,
                setMessages,
                isNewMessage,
                setIsNewMessage,
                lastScrollHeight,
                setLastScrollHeight,
            }}
        >
            {children}
        </ChatContext.Provider>
    )
}

export { ChatContextProvider }
export default ChatContext
