import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
const Header = () => {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const res = await fetch('/api/v1/conversations', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) return;

      const { data } = await res.json();
      const total = data.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
      setUnreadCount(total);
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
    }
  };

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-3 hover:opacity-80 transition">
          <img src="/logo.svg" alt="logo" className="w-10 h-10" />
          <span className="font-semibold text-lg text-gray-900">Swap Clothes</span>
        </Link>

        <div className="flex items-center space-x-3">
          <nav className="hidden sm:flex items-center space-x-6 mr-6">
            <Link to="/" className="text-sm text-gray-700 hover:text-gray-900 transition">
              Accueil
            </Link>
            <Link to="/exchanges" className="text-sm text-gray-700 hover:text-gray-900 transition">
              Échanges
            </Link>
            <Link to="/messages" className="text-sm text-gray-700 hover:text-gray-900 transition relative">
              Messages
              {unreadCount > 0 && (
                <span className="absolute -top-2 -right-3 inline-flex items-center justify-center h-5 w-5 rounded-full bg-red-600 text-white text-xs font-semibold">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <Link
              to="/add-item"
              className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"
            >
              + Ajouter
            </Link>
          </nav>
          <button className="px-3 py-2 rounded-lg text-sm text-gray-700 border border-gray-300 hover:bg-gray-50 transition">
            Connexion
          </button>
          <button className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition">
            Inscription
          </button>
        </div>
      </div>
    </header>
  )
};
export default Header;