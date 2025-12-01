import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { chatAPI } from '../services/api';
import { Send, Users, X, MessageCircle, Smile, MoreVertical } from 'lucide-react';
import { format } from 'date-fns';

const EventChat = ({ eventId, eventTitle, onClose }) => {
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState(0);
  const [typingUsers, setTypingUsers] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    loadMessages();
    
    if (socket && isConnected) {
      // Join event room
      socket.emit('join_event', eventId);

      // Listen for new messages
      socket.on('new_message', handleNewMessage);
      
      // Listen for user typing
      socket.on('user_typing', handleTyping);
      
      // Listen for participant updates
      socket.on('room_participants', handleParticipants);
      
      // Listen for user join/leave
      socket.on('user_joined', handleUserJoined);
      socket.on('user_left', handleUserLeft);
    }

    return () => {
      if (socket) {
        socket.emit('leave_event', eventId);
        socket.off('new_message', handleNewMessage);
        socket.off('user_typing', handleTyping);
        socket.off('room_participants', handleParticipants);
        socket.off('user_joined', handleUserJoined);
        socket.off('user_left', handleUserLeft);
      }
    };
  }, [socket, isConnected, eventId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadMessages = async () => {
    try {
      const response = await chatAPI.getMessages(eventId, { limit: 50 });
      // Handle different response formats
      const data = response.data?.data;
      if (Array.isArray(data)) {
        setMessages(data);
      } else if (data && Array.isArray(data.messages)) {
        setMessages(data.messages);
      } else {
        setMessages([]);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  const handleNewMessage = (message) => {
    setMessages(prev => [...prev, message]);
  };

  const handleTyping = ({ userId, userName, isTyping }) => {
    if (userId === user?.id) return;
    
    setTypingUsers(prev => {
      if (isTyping) {
        if (!prev.find(u => u.userId === userId)) {
          return [...prev, { userId, userName }];
        }
      } else {
        return prev.filter(u => u.userId !== userId);
      }
      return prev;
    });
  };

  const handleParticipants = ({ count }) => {
    setParticipants(count);
  };

  const handleUserJoined = ({ userName }) => {
    // Could show a system message here
    console.log(`${userName} joined the chat`);
  };

  const handleUserLeft = ({ userName }) => {
    console.log(`${userName} left the chat`);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim() || !socket || !isConnected) return;

    socket.emit('chat_message', {
      eventId,
      message: newMessage.trim()
    });

    setNewMessage('');
    
    // Clear typing indicator
    socket.emit('typing_stop', eventId);
  };

  const handleInputChange = (e) => {
    setNewMessage(e.target.value);

    if (!socket || !isConnected) return;

    // Send typing indicator
    socket.emit('typing_start', eventId);

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Stop typing after 2 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing_stop', eventId);
    }, 2000);
  };

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';
  };

  const formatMessageTime = (date) => {
    const msgDate = new Date(date);
    const now = new Date();
    const isToday = msgDate.toDateString() === now.toDateString();
    
    if (isToday) {
      return format(msgDate, 'h:mm a');
    }
    return format(msgDate, 'MMM d, h:mm a');
  };

  return (
    <div className="event-chat">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-info">
          <MessageCircle size={20} />
          <div>
            <h3>{eventTitle}</h3>
            <span className="participants">
              <Users size={14} />
              {participants} online
            </span>
          </div>
        </div>
        <div className="chat-actions">
          <button className="btn-icon" title="More options">
            <MoreVertical size={18} />
          </button>
          <button className="btn-icon" onClick={onClose} title="Close chat">
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Connection Status */}
      {!isConnected && (
        <div className="connection-status offline">
          <span className="status-dot"></span>
          Reconnecting...
        </div>
      )}

      {/* Messages */}
      <div className="chat-messages">
        {loading ? (
          <div className="chat-loading">
            <div className="spinner"></div>
          </div>
        ) : !Array.isArray(messages) || messages.length === 0 ? (
          <div className="chat-empty">
            <MessageCircle size={48} />
            <p>No messages yet</p>
            <span>Be the first to start the conversation!</span>
          </div>
        ) : (
          <>
            {messages.map((msg, index) => {
              const isOwn = msg.user_id === user?.id;
              const showAvatar = index === 0 || messages[index - 1]?.user_id !== msg.user_id;
              
              return (
                <div
                  key={msg.id}
                  className={`message ${isOwn ? 'own' : ''} ${!showAvatar ? 'grouped' : ''}`}
                >
                  {!isOwn && showAvatar && (
                    <div className="message-avatar">
                      {msg.user_avatar ? (
                        <img src={msg.user_avatar} alt={msg.user_name} />
                      ) : (
                        <span>{getInitials(msg.user_name)}</span>
                      )}
                    </div>
                  )}
                  <div className="message-content">
                    {!isOwn && showAvatar && (
                      <span className="message-author">{msg.user_name}</span>
                    )}
                    <div className="message-bubble">
                      <p>{msg.message}</p>
                      <span className="message-time">{formatMessageTime(msg.created_at)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Typing Indicator */}
      {typingUsers.length > 0 && (
        <div className="typing-indicator">
          <div className="typing-dots">
            <span></span><span></span><span></span>
          </div>
          <span>
            {typingUsers.length === 1
              ? `${typingUsers[0].userName} is typing...`
              : `${typingUsers.length} people are typing...`}
          </span>
        </div>
      )}

      {/* Input */}
      <form className="chat-input" onSubmit={handleSendMessage}>
        <button type="button" className="btn-icon emoji-btn" title="Add emoji">
          <Smile size={20} />
        </button>
        <input
          ref={inputRef}
          type="text"
          placeholder="Type a message..."
          value={newMessage}
          onChange={handleInputChange}
          disabled={!isConnected}
        />
        <button
          type="submit"
          className="send-btn"
          disabled={!newMessage.trim() || !isConnected}
        >
          <Send size={20} />
        </button>
      </form>

      <style>{`
        .event-chat {
          display: flex;
          flex-direction: column;
          height: 100%;
          background: var(--bg-secondary);
          border-radius: var(--radius-lg);
          overflow: hidden;
          border: 1px solid var(--border-color);
        }

        .chat-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 20px;
          background: var(--card-bg);
          border-bottom: 1px solid var(--border-color);
        }

        .chat-info {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .chat-info svg {
          color: var(--accent-primary);
        }

        .chat-info h3 {
          font-size: 1rem;
          margin: 0;
          color: var(--text-primary);
        }

        .participants {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .chat-actions {
          display: flex;
          gap: 8px;
        }

        .connection-status {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 8px;
          font-size: 0.8rem;
        }

        .connection-status.offline {
          background: rgba(239, 68, 68, 0.1);
          color: var(--danger);
        }

        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: currentColor;
          animation: pulse 1.5s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }

        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .chat-loading, .chat-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: var(--text-muted);
          gap: 12px;
        }

        .chat-empty p {
          font-size: 1.1rem;
          font-weight: 500;
          margin: 0;
        }

        .chat-empty span {
          font-size: 0.9rem;
        }

        .message {
          display: flex;
          gap: 10px;
          max-width: 80%;
        }

        .message.own {
          margin-left: auto;
          flex-direction: row-reverse;
        }

        .message.grouped {
          margin-top: -4px;
        }

        .message.grouped .message-avatar {
          visibility: hidden;
        }

        .message-avatar {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          background: var(--accent-gradient);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          font-size: 0.75rem;
          font-weight: 600;
          color: white;
          overflow: hidden;
        }

        .message-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .message-content {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .message-author {
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--accent-primary);
          margin-left: 12px;
        }

        .message-bubble {
          background: var(--card-bg);
          padding: 10px 14px;
          border-radius: 16px;
          border-top-left-radius: 4px;
          position: relative;
        }

        .message.own .message-bubble {
          background: var(--accent-gradient);
          color: white;
          border-radius: 16px;
          border-top-right-radius: 4px;
          border-top-left-radius: 16px;
        }

        .message-bubble p {
          margin: 0;
          word-wrap: break-word;
          line-height: 1.4;
        }

        .message-time {
          display: block;
          font-size: 0.65rem;
          color: var(--text-muted);
          margin-top: 4px;
          text-align: right;
        }

        .message.own .message-time {
          color: rgba(255, 255, 255, 0.7);
        }

        .typing-indicator {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 20px;
          font-size: 0.8rem;
          color: var(--text-muted);
        }

        .typing-dots {
          display: flex;
          gap: 3px;
        }

        .typing-dots span {
          width: 6px;
          height: 6px;
          background: var(--text-muted);
          border-radius: 50%;
          animation: typing 1.4s infinite both;
        }

        .typing-dots span:nth-child(2) { animation-delay: 0.2s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.4s; }

        @keyframes typing {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }

        .chat-input {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 16px 20px;
          background: var(--card-bg);
          border-top: 1px solid var(--border-color);
        }

        .emoji-btn {
          color: var(--text-muted);
        }

        .chat-input input {
          flex: 1;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          border-radius: 24px;
          padding: 12px 20px;
          color: var(--text-primary);
          font-size: 0.95rem;
          outline: none;
          transition: border-color var(--transition-fast);
        }

        .chat-input input:focus {
          border-color: var(--accent-primary);
        }

        .chat-input input::placeholder {
          color: var(--text-muted);
        }

        .chat-input input:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .send-btn {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: var(--accent-gradient);
          border: none;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform var(--transition-fast), opacity var(--transition-fast);
        }

        .send-btn:hover:not(:disabled) {
          transform: scale(1.05);
        }

        .send-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
};

export default EventChat;

