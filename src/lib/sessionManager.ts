/**
 * Session Manager for Guest Users
 * Manages session_id for guest cart operations
 */

const SESSION_ID_KEY = 'guest_session_id';

export const sessionManager = {
  /**
   * Get or create a guest session ID
   */
  getSessionId(): string {
    let sessionId = localStorage.getItem(SESSION_ID_KEY);
    if (!sessionId) {
      sessionId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem(SESSION_ID_KEY, sessionId);
    }
    return sessionId;
  },

  /**
   * Set session ID (used when backend returns a session_id)
   */
  setSessionId(sessionId: string): void {
    localStorage.setItem(SESSION_ID_KEY, sessionId);
  },

  /**
   * Clear guest session (on login)
   */
  clearSession(): void {
    localStorage.removeItem(SESSION_ID_KEY);
  },

  /**
   * Check if session exists
   */
  hasSession(): boolean {
    return !!localStorage.getItem(SESSION_ID_KEY);
  },
};
