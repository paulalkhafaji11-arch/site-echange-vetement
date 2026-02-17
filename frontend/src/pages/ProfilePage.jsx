import React, { useState, useEffect } from 'react'
import Header from '../components/Header'
import ItemCard from '../components/ItemCard'
import MatchingItems from '../components/MatchingItems'
import BadgeList from '../components/BadgeList'
import ReliableUserBadge from '../components/ReliableUserBadge'
import UserRatings from '../components/UserRatings'
import ExchangeHistory from '../components/ExchangeHistory'



export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [recommendedItems, setRecommendedItems] = useState([]);
  const [recommendedLoading, setRecommendedLoading] = useState(false);
  const [recommendedError, setRecommendedError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/v1/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.data);
        }
      } catch (err) {
        console.error('Failed to fetch profile:', err);
      } finally {
        setLoading(false);
      }
    };

    const fetchItems = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/v1/items?proprietaire=me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const { data } = await res.json();
          setItems(data || []);
        }
      } catch (err) {
        console.error('Failed to fetch items:', err);
      }
    };

    const fetchRecommendedExchanges = async () => {
      try {
        setRecommendedLoading(true);
        setRecommendedError(null);
        const token = localStorage.getItem('token');
        const res = await fetch('/api/v1/users/me/recommended-exchanges?limit=6', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const { data } = await res.json();
          setRecommendedItems(data || []);
        } else {
          setRecommendedError('Impossible de charger les recommandations');
        }
      } catch (err) {
        console.error('Failed to fetch recommended exchanges:', err);
        setRecommendedError('Erreur lors du chargement des recommandations');
      } finally {
        setRecommendedLoading(false);
      }
    };

    fetchProfile();
    fetchItems();
    fetchRecommendedExchanges();
  }, []);

  return (
    <div>
      <Header />

      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile card */}
          <aside className="bg-white rounded-xl shadow p-6 flex flex-col items-center">
            {user && (
              <>
                <img src={user.avatar || '/logo.svg'} alt="avatar" className="w-32 h-32 rounded-full object-cover border-4 border-blue-200" />
                <h2 className="mt-4 text-2xl font-semibold">{user.name}</h2>
                <p className="mt-2 text-sm text-gray-500">{user.ville || 'Localisation non renseignée'}, FR</p>

                <div className="mt-4 flex items-center space-x-3">
                  <div className="flex items-center text-yellow-400">
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 20 20"><path d="M10 15l-5.878 3.09 1.122-6.545L.488 6.91l6.561-.954L10 0l2.951 5.956 6.561.954-4.756 4.635 1.122 6.545z"/></svg>
                    <span className="ml-2 font-medium">
                      {user.rating?.average ? user.rating.average.toFixed(1) : 'N/A'}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">({user.rating?.count || 0} avis)</span>
                </div>

                <div className="mt-4 w-full flex justify-center">
                  <ReliableUserBadge user={user} size="md" showLabel={true} />
                </div>

                <div className="mt-4 w-full">
                  <BadgeList userId={user._id} />
                </div>

                <button className="mt-6 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                  Modifier le profil
                </button>
              </>
            )}
          </aside>

          {/* Published items */}
          <section className="lg:col-span-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">Vêtements publiés</h3>
              <p className="text-sm text-gray-500">{items.length} articles</p>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => (
                <ItemCard key={item._id} item={item} />
              ))}
            </div>

            {items.length === 0 && (
              <div className="mt-4 text-center py-8 bg-gray-50 rounded-lg">
                <p className="text-gray-600">Vous n'avez pas encore d'articles publiés</p>
              </div>
            )}

            <div className="mt-8 bg-white rounded-xl shadow p-6">
              <h4 className="text-lg font-semibold mb-4">Échanges recommandés pour vous</h4>
              <MatchingItems 
                items={recommendedItems}
                loading={recommendedLoading}
                error={recommendedError}
              />
            </div>

            <div className="bg-white rounded-xl shadow p-6">
              <h4 className="text-lg font-semibold mb-4">Historique des échanges</h4>
              {user && <ExchangeHistory userId={user._id} />}
            </div>

            <div className="bg-white rounded-xl shadow p-6">
              {user && <UserRatings userId={user._id} userName={user.name} />}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t mt-12 bg-gray-50">
        <div className="max-w-6xl mx-auto px-6 py-6 text-sm text-gray-500">© {new Date().getFullYear()} Swap Clothes — Éco-responsable</div>
      </footer>
    </div>
  )
}
