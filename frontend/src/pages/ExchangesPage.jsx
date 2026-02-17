import React, { useState, useEffect } from 'react'
import Header from '../components/Header'
import ExchangeHistory from '../components/ExchangeHistory'

const initialExchanges = [
  {
    id: 'ex1',
    title: 'Échange #1001',
    items: ['Robe d’été', 'Veste en jean'],
    status: 'en_attente',
    other: { name: 'Marine Dupont' },
    updatedAt: '2026-02-10'
  },
  {
    id: 'ex2',
    title: 'Échange #1002',
    items: ['Pull en laine', 'Robe fleurie'],
    status: 'accepté',
    other: { name: 'Julien Martin' },
    updatedAt: '2026-02-09'
  },
  {
    id: 'ex3',
    title: 'Échange #1003',
    items: ['Veste en cuir'],
    status: 'envoyé',
    other: { name: 'Claire L.' },
    updatedAt: '2026-02-08'
  }
]

export default function ExchangesPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/v1/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.data);
        }
      } catch (err) {
        console.error('Failed to fetch user:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  return (
    <div>
      <Header />
      <main className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-2xl font-semibold mb-2">Mes échanges</h1>
        <p className="text-gray-600 mb-8">Gérez vos propositions d'échange et vérifiez les paiements sécurisés</p>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 text-blue-600">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        ) : currentUser ? (
          <ExchangeHistory userId={currentUser._id} />
        ) : (
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-800">
            Veuillez vous connecter pour voir vos échanges
          </div>
        )}
      </main>
    </div>
  )
}
