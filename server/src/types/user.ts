enum USER_CONNECTION_STATUS {
	OFFLINE = "offline",
	ONLINE = "online",
}

interface User {
	username: string
	roomId: string
	status: USER_CONNECTION_STATUS
	cursorPosition: number
	typing: boolean
	currentFile: string | null
	socketId: string
	selectionStart?: number
	selectionEnd?: number
	// First user to join a room is promoted to admin; only admins may broadcast.
	isAdmin?: boolean
}

export { USER_CONNECTION_STATUS, User }
