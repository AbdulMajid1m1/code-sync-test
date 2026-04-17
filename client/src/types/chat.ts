interface ChatMessage {
    id: string
    message: string
    username: string
    timestamp: string
    // When true the message is a system-level broadcast from an admin
    // and should be styled distinctly in the chat list.
    isBroadcast?: boolean
}

interface ChatContext {
    messages: ChatMessage[]
    setMessages: (
        messages: ChatMessage[] | ((messages: ChatMessage[]) => ChatMessage[]),
    ) => void
    isNewMessage: boolean
    setIsNewMessage: (isNewMessage: boolean) => void
    lastScrollHeight: number
    setLastScrollHeight: (lastScrollHeight: number) => void
}

// Max characters accepted for a broadcast payload; enforced on both
// client (form validation) and server (socket handler) to keep the
// contract identical across the wire.
export const BROADCAST_MAX_LENGTH = 500

export { ChatContext, ChatMessage }
