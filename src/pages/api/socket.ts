import { NextApiRequest } from 'next'
import { NextApiResponseServerIO, SocketServer } from '../../types/socket'
import { initSocketServer } from '../../lib/socket-server'

export const config = {
  api: {
    bodyParser: false,
  },
}

const SocketHandler = (req: NextApiRequest, res: NextApiResponseServerIO) => {
  if (!res.socket.server.io) {
    console.log('🚀 Initializing Socket.io server...')
    
    const httpServer = res.socket.server as SocketServer
    const io = initSocketServer(httpServer)
    res.socket.server.io = io
    
    console.log('✅ Socket.io server initialized')
  } else {
    console.log('✅ Socket.io server already running')
  }
  
  res.end()
}

export default SocketHandler
