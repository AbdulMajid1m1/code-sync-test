import { useSocket } from "@/context/SocketContext"
import { BROADCAST_MAX_LENGTH } from "@/types/chat"
import { SocketEvent } from "@/types/socket"
import { FormEvent, useEffect, useRef, useState } from "react"
import { toast } from "react-hot-toast"
import { IoClose, IoMegaphoneOutline } from "react-icons/io5"

interface BroadcastModalProps {
    open: boolean
    onClose: () => void
}

/**
 * Admin-only modal for composing and sending a broadcast.
 *
 * The actual UI is mounted unconditionally by the sidebar (so the
 * button can stay where it is) and only renders its overlay when
 * `open` flips true. Keeping open-state management outside this
 * component avoids prop-drilling toast state for simple close-on-send.
 */
function BroadcastModal({ open, onClose }: BroadcastModalProps) {
    const { socket } = useSocket()
    const [value, setValue] = useState("")
    const textareaRef = useRef<HTMLTextAreaElement | null>(null)

    // Autofocus on open for keyboard-first users; also clear previous
    // draft content so the modal always opens blank.
    useEffect(() => {
        if (open) {
            setValue("")
            // setTimeout gives the DOM a frame to mount the textarea
            // before attempting focus (the overlay animates in).
            setTimeout(() => textareaRef.current?.focus(), 0)
        }
    }, [open])

    // Close on Escape — matches the common modal UX pattern.
    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose()
        }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [open, onClose])

    if (!open) return null

    const trimmed = value.trim()
    const isValid = trimmed.length > 0 && trimmed.length <= BROADCAST_MAX_LENGTH
    const charsLeft = BROADCAST_MAX_LENGTH - value.length

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        if (!isValid) {
            toast.error(
                trimmed.length === 0
                    ? "Broadcast cannot be empty"
                    : `Max ${BROADCAST_MAX_LENGTH} characters`,
            )
            return
        }
        socket.emit(SocketEvent.BROADCAST_MESSAGE, { message: trimmed })
        toast.success("Broadcast sent")
        onClose()
    }

    return (
        <div
            // Fixed overlay; click-outside closes, matches modal convention.
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 px-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose()
            }}
        >
            <div
                className="w-full max-w-md rounded-lg border border-darkHover bg-dark p-5 shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-labelledby="broadcast-title"
            >
                {/* Header */}
                <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <IoMegaphoneOutline
                            className="text-primary"
                            size={22}
                        />
                        <h2
                            id="broadcast-title"
                            className="text-lg font-semibold text-white"
                        >
                            Send broadcast
                        </h2>
                    </div>
                    <button
                        type="button"
                        aria-label="Close"
                        onClick={onClose}
                        className="rounded p-1 text-white/70 transition-colors hover:bg-darkHover hover:text-white"
                    >
                        <IoClose size={22} />
                    </button>
                </div>

                <p className="mb-3 text-sm text-white/70">
                    This message will appear as a system notification for
                    everyone currently in the room.
                </p>

                <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                    <textarea
                        ref={textareaRef}
                        value={value}
                        onChange={(e) =>
                            setValue(
                                // Hard-cap input so the counter never goes
                                // negative and the server never rejects.
                                e.target.value.slice(0, BROADCAST_MAX_LENGTH),
                            )
                        }
                        placeholder="Type your announcement..."
                        rows={4}
                        className="w-full resize-none rounded-md border border-darkHover bg-darkHover/50 p-3 text-sm text-white outline-none placeholder:text-white/40 focus:border-primary"
                    />

                    <div className="flex items-center justify-between text-xs">
                        <span className="text-white/50">
                            Admins only — visible to all connected users.
                        </span>
                        <span
                            className={
                                charsLeft < 50
                                    ? "text-danger"
                                    : "text-white/50"
                            }
                        >
                            {charsLeft} / {BROADCAST_MAX_LENGTH}
                        </span>
                    </div>

                    <div className="mt-1 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-md border border-darkHover px-4 py-2 text-sm text-white/80 transition-colors hover:bg-darkHover"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={!isValid}
                            className="flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <IoMegaphoneOutline size={16} />
                            Send
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}

export default BroadcastModal
