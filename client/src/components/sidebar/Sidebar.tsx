import BroadcastModal from "@/components/chats/BroadcastModal"
import SidebarButton from "@/components/sidebar/sidebar-views/SidebarButton"
import { useAppContext } from "@/context/AppContext"
import { useSocket } from "@/context/SocketContext"
import { useViews } from "@/context/ViewContext"
import useResponsive from "@/hooks/useResponsive"
import useWindowDimensions from "@/hooks/useWindowDimensions"
import { ACTIVITY_STATE } from "@/types/app"
import { SocketEvent } from "@/types/socket"
import { VIEWS } from "@/types/view"
import { IoCodeSlash, IoMegaphoneOutline } from "react-icons/io5"
import { MdOutlineDraw } from "react-icons/md"
import cn from "classnames"
import { Tooltip } from 'react-tooltip'
import { useState } from 'react'
import { tooltipStyles } from "./tooltipStyles"

function Sidebar() {
    const {
        activeView,
        isSidebarOpen,
        viewComponents,
        viewIcons,
        setIsSidebarOpen,
    } = useViews()
    const { minHeightReached } = useResponsive()
    const { activityState, setActivityState, currentUser } = useAppContext()
    const { socket } = useSocket()
    const { isMobile } = useWindowDimensions()
    const [showTooltip, setShowTooltip] = useState(true)
    // Controls the admin broadcast modal. Lives here because the trigger
    // icon lives in this sidebar, and because the modal is a sibling
    // overlay that shouldn't be gated by the active sidebar view.
    const [isBroadcastOpen, setIsBroadcastOpen] = useState(false)

    const changeState = () => {
        setShowTooltip(false)
        if (activityState === ACTIVITY_STATE.CODING) {
            setActivityState(ACTIVITY_STATE.DRAWING)
            socket.emit(SocketEvent.REQUEST_DRAWING)
        } else {
            setActivityState(ACTIVITY_STATE.CODING)
        }

        if (isMobile) {
            setIsSidebarOpen(false)
        }
    }

    // Admin is determined by the server on JOIN_ACCEPTED (first user in
    // the room). Non-admins simply never render the button.
    const isAdmin = currentUser?.isAdmin === true

    return (
        <aside className="flex w-full md:h-full md:max-h-full md:min-h-full md:w-auto">
            <div
                className={cn(
                    // Mobile: horizontally scrollable bottom rail so extra
                    // buttons (e.g. admin broadcast) always remain reachable
                    // no matter how narrow the viewport gets.
                    // Desktop (md+): vertical fixed-width side rail.
                    "fixed bottom-0 left-0 z-50 flex h-[50px] w-full items-center gap-2 self-end overflow-x-auto overflow-y-hidden border-t border-darkHover bg-dark px-2 md:static md:h-full md:w-[50px] md:min-w-[50px] md:flex-col md:gap-4 md:overflow-hidden md:border-r md:border-t-0 md:px-0 md:p-2 md:pt-4",
                    {
                        hidden: minHeightReached,
                    },
                )}
            >
                <SidebarButton
                    viewName={VIEWS.FILES}
                    icon={viewIcons[VIEWS.FILES]}
                />
                <SidebarButton
                    viewName={VIEWS.CHATS}
                    icon={viewIcons[VIEWS.CHATS]}
                />
                <SidebarButton
                    viewName={VIEWS.COPILOT}
                    icon={viewIcons[VIEWS.COPILOT]}
                />
                <SidebarButton
                    viewName={VIEWS.RUN}
                    icon={viewIcons[VIEWS.RUN]}
                />
                <SidebarButton
                    viewName={VIEWS.CLIENTS}
                    icon={viewIcons[VIEWS.CLIENTS]}
                />
                <SidebarButton
                    viewName={VIEWS.SETTINGS}
                    icon={viewIcons[VIEWS.SETTINGS]}
                />

                {/* Admin-only broadcast trigger. Rendered inline with the
                    other icons so it visually slots into the rail at all
                    viewport sizes (bottom on mobile, side on desktop). */}
                {isAdmin && (
                    <div className="flex h-fit shrink-0 items-center justify-center">
                        <button
                            type="button"
                            onClick={() => setIsBroadcastOpen(true)}
                            className="flex items-center justify-center rounded p-1.5 text-primary transition-colors duration-200 ease-in-out hover:bg-[#3D404A]"
                            data-tooltip-id="broadcast-tooltip"
                            data-tooltip-content="Send broadcast to room"
                            aria-label="Send broadcast"
                        >
                            <IoMegaphoneOutline size={28} />
                        </button>
                        <Tooltip
                            id="broadcast-tooltip"
                            place="right"
                            offset={15}
                            className="!z-50"
                            style={tooltipStyles}
                            noArrow={false}
                            positionStrategy="fixed"
                            float={true}
                        />
                    </div>
                )}

                {/* Button to change activity state coding or drawing */}
                <div className="flex h-fit items-center justify-center">
                    <button
                        className="justify-cente flex items-center  rounded p-1.5 transition-colors duration-200 ease-in-out hover:bg-[#3D404A]"
                        onClick={changeState}
                        onMouseEnter={() => setShowTooltip(true)}
                        data-tooltip-id="activity-state-tooltip"
                        data-tooltip-content={
                            activityState === ACTIVITY_STATE.CODING
                                ? "Switch to Drawing Mode"
                                : "Switch to Coding Mode"
                        }
                    >
                        {activityState === ACTIVITY_STATE.CODING ? (
                            <MdOutlineDraw size={30} />
                        ) : (
                            <IoCodeSlash size={30} />
                        )}
                    </button>
                    {showTooltip && (
                        <Tooltip
                            id="activity-state-tooltip"
                            place="right"
                            offset={15}
                            className="!z-50"
                            style={tooltipStyles}
                            noArrow={false}
                            positionStrategy="fixed"
                            float={true}
                        />
                    )}
                </div>
            </div>
            <div
                className="absolute left-0 top-0 z-20 w-full flex-col bg-dark md:static md:min-w-[300px]"
                style={isSidebarOpen ? {} : { display: "none" }}
            >
                {/* Render the active view component */}
                {viewComponents[activeView]}
            </div>

            {/* Modal overlay mounted once at the sidebar root so it can
                overlay the editor regardless of which view is active. */}
            <BroadcastModal
                open={isBroadcastOpen}
                onClose={() => setIsBroadcastOpen(false)}
            />
        </aside>
    )
}

export default Sidebar
