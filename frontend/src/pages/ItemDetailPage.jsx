import React, { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import Header from '../components/Header'
import OwnerProfile from '../components/OwnerProfile'
import SimilarItems from '../components/SimilarItems'
import MatchingItems from '../components/MatchingItems'
import StartConversationButton from '../components/StartConversationButton'
import ExchangeProposalModal from '../components/ExchangeProposalModal'

const sampleItem = {
  id: '1',
  title: 'Robe d\'été longue',
  brand: 'Zara',
  size: 'M',
  condition: 'like_new',
  estimatedValue: 2500,
  images: ['/logo.svg'],
  ownerId: 'owner-123'
}

export default function ItemDetailPage() {
  const { id } = useParams();
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [matchingItems, setMatchingItems] = useState([]);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [matchingError, setMatchingError] = useState(null);

  // in real app fetch item by id
  const item = sampleItem

  // Fetch matching items
  useEffect(() => {
    const fetchMatching = async () => {
      try {
        setMatchingLoading(true);
        setMatchingError(null);
        const response = await fetch(`/api/v1/items/${id}/matching?limit=6`);
        if (!response.ok) throw new Error('Failed to fetch matching items');
        const data = await response.json();
        setMatchingItems(data.data || []);
      } catch (err) {
        setMatchingError(err.message);
      } finally {
        setMatchingLoading(false);
      }
    };

    if (id) fetchMatching();
  }, [id]);

  return (
    <div>
      <Header />

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow overflow-hidden">
              <div className="h-96 bg-gray-50 flex items-center justify-center">
                <img src={item.images[0]} alt={item.title} className="h-80 object-contain" />
              </div>
              <div className="p-6">
                <h1 className="text-2xl font-semibold">{item.title}</h1>
                <div className="mt-3 text-gray-600">{item.brand} • Taille {item.size} • État: {item.condition}</div>
                <div className="mt-2 text-2xl font-bold text-sage">{(item.estimatedValue/100).toFixed(2)} €</div>

                <div className="mt-4 flex flex-col gap-3">
                  <div className="flex gap-3">
                    <button onClick={() => setShowExchangeModal(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex-1 hover:bg-blue-700 transition">Proposer un échange</button>
                    <button className="px-4 py-2 border rounded-lg bg-white flex-1 hover:bg-gray-50 transition">Ajouter un complément</button>
                  </div>
                  <StartConversationButton itemId={item.id} sellerId={item.ownerId} />
                </div>

                <section className="mt-6">
                  <h3 className="font-semibold">Description</h3>
                  <p className="mt-2 text-gray-600">Belle robe estivale en très bon état, peu portée. Matières naturelles.</p>
                </section>
              </div>
            </div>

            <div className="mt-6">
              <SimilarItems />
            </div>

            <div className="mt-8">
              <h3 className="text-xl font-semibold mb-4">Articles équivalents</h3>
              <MatchingItems 
                items={matchingItems}
                loading={matchingLoading}
                error={matchingError}
                onProposalClick={(item) => {
                  // Could implement if we want to propose with pre-selected item
                  setShowExchangeModal(true);
                }}
              />
            </div>
          </div>

          <aside>
            <OwnerProfile owner={{ id: item.ownerId, name: 'Marine Dupont', rating: 4.8, reviews: 120 }} />
          </aside>
        </div>
      </main>

      {showExchangeModal && (
        <ExchangeProposalModal 
          itemId={item.id} 
          sellerId={item.ownerId}
          onClose={() => setShowExchangeModal(false)}
        />
      )}
    </div>
  )
}
