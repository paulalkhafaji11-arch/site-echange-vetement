import React from 'react';
import { useNavigate } from 'react-router-dom';
import AddItemForm from '../components/AddItemForm';

export default function AddItemPage() {
  const navigate = useNavigate();

  const handleSuccess = () => {
    navigate('/');
  };

  return (
    <div>
      <AddItemForm onSuccess={handleSuccess} />
    </div>
  );
}
