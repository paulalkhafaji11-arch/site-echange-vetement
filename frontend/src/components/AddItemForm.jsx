import React, { useState, useEffect, useRef } from 'react';

const ALLOWED_SIZES = [
  'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL',
  '34', '36', '38', '40', '42', '44', '46', '48', '50', 'TU'
];

const ETAT_OPTIONS = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'tres_bon_etat', label: 'Très bon état' },
  { value: 'bon_etat', label: 'Bon état' },
  { value: 'correct', label: 'Correct' }
];

const CATEGORIES = [
  'T-shirts', 'Chemises', 'Robes', 'Pantalons', 'Jeans',
  'Jupes', 'Vestes', 'Pulls', 'Chaussures', 'Accessoires', 'Autre'
];

const DRAFT_KEY = 'item_form_draft';
const DRAFT_BACKUP_INTERVAL = 5000;

export default function AddItemForm({ itemId = null, onSuccess = () => {} }) {
  const [formData, setFormData] = useState({
    titre: '',
    description: '',
    marque: '',
    categorie: '',
    taille: '',
    etat: 'bon_etat',
    prix: '',
    valeurEchange: '',
    disponibleEchange: false,
    images: []
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [imagePreviews, setImagePreviews] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [draftSaved, setDraftSaved] = useState(false);
  const [isEditMode, setIsEditMode] = useState(!!itemId);
  const [loading, setLoading] = useState(!!itemId);
  const draftTimeoutRef = useRef(null);

  // Load draft or item on mount
  useEffect(() => {
    if (itemId) {
      loadExistingItem();
    } else {
      loadDraft();
    }
  }, [itemId]);

  // Auto-save draft on form changes
  useEffect(() => {
    if (draftTimeoutRef.current) clearTimeout(draftTimeoutRef.current);
    draftTimeoutRef.current = setTimeout(() => {
      if (!isEditMode) saveDraft();
    }, DRAFT_BACKUP_INTERVAL);
    return () => clearTimeout(draftTimeoutRef.current);
  }, [formData, imagePreviews, isEditMode]);

  const loadDraft = () => {
    try {
      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft) {
        const parsed = JSON.parse(draft);
        setFormData(parsed.formData || {});
        setDraftSaved(true);
        setTimeout(() => setDraftSaved(false), 3000);
      }
    } catch (err) {
      console.error('Failed to load draft:', err);
    }
  };

  const saveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ formData, timestamp: new Date().toISOString() }));
      setDraftSaved(true);
      setTimeout(() => setDraftSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save draft:', err);
    }
  };

  const loadExistingItem = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/v1/items/${itemId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error('Item not found');

      const { data } = await res.json();
      setFormData({
        titre: data.titre || '',
        description: data.description || '',
        marque: data.marque || '',
        categorie: data.categorie || '',
        taille: data.taille || '',
        etat: data.etat || 'bon_etat',
        prix: data.prix || '',
        valeurEchange: data.valeurEchange || '',
        disponibleEchange: data.disponibleEchange || false,
        images: data.images || []
      });

      if (data.images && data.images.length > 0) {
        const previews = data.images.map((url) => ({ preview: url, file: null, existing: true }));
        setImagePreviews(previews);
      }
    } catch (err) {
      setError('Échec du chargement de l\'article');
    } finally {
      setLoading(false);
    }
  };

  const validateField = (name, value) => {
    let error = '';

    switch (name) {
      case 'titre':
        if (!value || !value.trim()) error = 'Titre est requis';
        else if (value.trim().length > 140) error = 'Maximum 140 caractères';
        break;

      case 'description':
        if (!value || !value.trim()) error = 'Description est requise';
        else if (value.trim().length > 4000) error = 'Maximum 4000 caractères';
        break;

      case 'marque':
        if (!value || !value.trim()) error = 'Marque est requise';
        else if (value.trim().length > 100) error = 'Maximum 100 caractères';
        break;

      case 'categorie':
        if (!value) error = 'Catégorie est requise';
        else if (!CATEGORIES.includes(value)) error = 'Catégorie invalide';
        break;

      case 'taille':
        if (!value) error = 'Taille est requise';
        else if (!ALLOWED_SIZES.includes(value)) error = 'Taille invalide';
        break;

      case 'etat':
        if (!value) error = 'État est requis';
        else if (!['neuf', 'tres_bon_etat', 'bon_etat', 'correct'].includes(value)) error = 'État invalide';
        break;

      case 'prix':
        if (!value) error = 'Prix est requis';
        else if (isNaN(Number(value))) error = 'Prix doit être un nombre';
        else if (Number(value) < 0) error = 'Prix doit être positif';
        break;

      case 'valeurEchange':
        if (value && isNaN(Number(value))) error = 'Doit être un nombre';
        else if (value && Number(value) < 0) error = 'Doit être positif';
        break;

      default:
        break;
    }

    return error;
  };

  const validateForm = () => {
    const errors = {};
    errors.titre = validateField('titre', formData.titre);
    errors.description = validateField('description', formData.description);
    errors.marque = validateField('marque', formData.marque);
    errors.categorie = validateField('categorie', formData.categorie);
    errors.taille = validateField('taille', formData.taille);
    errors.etat = validateField('etat', formData.etat);
    errors.prix = validateField('prix', formData.prix);
    errors.images = imagePreviews.length === 0 ? 'Au moins 1 image est requise' : '';
    return errors;
  };

  const isFormValid = () => {
    const errors = validateForm();
    return !Object.values(errors).some((err) => err);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: newValue
    }));

    if (type !== 'checkbox') {
      const error = validateField(name, newValue);
      setFieldErrors((prev) => ({
        ...prev,
        [name]: error
      }));
    }
  };

  const handleImageSelect = (e) => {
    const files = Array.from(e.target.files || []);

    if (files.length + imagePreviews.length > 5) {
      setError('Maximum 5 images allowed');
      return;
    }

    const newPreviews = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      existing: false
    }));

    setImagePreviews((prev) => [...prev, ...newPreviews]);
    setFieldErrors((prev) => ({ ...prev, images: '' }));
    setError('');
  };

  const removeImage = (index) => {
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async () => {
    const newImages = imagePreviews.filter((img) => !img.existing && img.file);
    if (newImages.length === 0) {
      return formData.images || [];
    }

    try {
      const formDataMultipart = new FormData();
      newImages.forEach((img) => {
        formDataMultipart.append('images', img.file);
      });

      const token = localStorage.getItem('token');
      const xhr = new XMLHttpRequest();

      return new Promise((resolve, reject) => {
        xhr.upload.addEventListener('progress', (e) => {
          if (e.lengthComputable) {
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
          }
        });

        xhr.addEventListener('load', () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const res = JSON.parse(xhr.responseText);
              const newUrls = res.data.map((img) => img.url);
              const existingUrls = imagePreviews.filter((img) => img.existing).map((img) => img.preview);
              resolve([...existingUrls, ...newUrls]);
            } catch (err) {
              reject(new Error('Failed to parse upload response'));
            }
          } else {
            try {
              const err = JSON.parse(xhr.responseText);
              reject(new Error(err.error || 'Upload failed'));
            } catch {
              reject(new Error('Upload failed'));
            }
          }
        });

        xhr.addEventListener('error', () => {
          reject(new Error('Network error during upload'));
        });

        xhr.open('POST', '/api/v1/uploads/items');
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        xhr.send(formDataMultipart);
      });
    } catch (err) {
      throw new Error(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const errors = validateForm();
    setFieldErrors(errors);

    if (Object.values(errors).some((err) => err)) {
      setError('Veuillez corriger les erreurs');
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const imageUrls = await uploadImages();

      const token = localStorage.getItem('token');
      const method = isEditMode ? 'PUT' : 'POST';
      const url = isEditMode ? `/api/v1/items/${itemId}` : '/api/v1/items';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...formData,
          prix: Number(formData.prix),
          valeurEchange: formData.valeurEchange ? Number(formData.valeurEchange) : undefined,
          images: imageUrls
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || `Failed to ${isEditMode ? 'update' : 'create'} item`);
      }

      const successMsg = isEditMode ? 'Vêtement modifié !' : 'Vêtement ajouté !';
      setSuccess(successMsg);

      if (!isEditMode) {
        setFormData({
          titre: '',
          description: '',
          marque: '',
          categorie: '',
          taille: '',
          etat: 'bon_etat',
          prix: '',
          valeurEchange: '',
          disponibleEchange: false,
          images: []
        });
        setImagePreviews([]);
        setFieldErrors({});
        localStorage.removeItem(DRAFT_KEY);
      }

      setTimeout(() => {
        onSuccess();
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setDraftSaved(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-700">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">
              {isEditMode ? 'Modifier le vêtement' : 'Ajouter un vêtement'}
            </h1>
            <p className="mt-2 text-gray-600">
              {isEditMode ? 'Mettez à jour les infos' : 'Remplissez tous les champs'}
            </p>
          </div>

          {/* Messages */}
          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
              <svg className="h-5 w-5 text-red-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <p className="text-red-800 text-sm font-medium">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start">
              <svg className="h-5 w-5 text-green-400 mt-0.5 mr-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <p className="text-green-800 text-sm font-medium">{success}</p>
            </div>
          )}

          {draftSaved && !isEditMode && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
              <div className="flex items-center">
                <svg className="h-4 w-4 text-blue-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <p className="text-blue-800 text-sm font-medium">Brouillon sauvegardé</p>
              </div>
              <button type="button" onClick={clearDraft} className="text-xs text-blue-600 hover:text-blue-800 underline">
                Effacer
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Titre */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Titre <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="titre"
                value={formData.titre}
                onChange={handleInputChange}
                placeholder="Ex: T-shirt noir Nike"
                maxLength="140"
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                  fieldErrors.titre ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              <div className="flex justify-between mt-1">
                <p className="text-xs text-gray-500">{formData.titre.length}/140</p>
                {fieldErrors.titre && <p className="text-xs text-red-600 font-medium">{fieldErrors.titre}</p>}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Décrivez l'état..."
                maxLength="4000"
                rows="4"
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition resize-none ${
                  fieldErrors.description ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              <div className="flex justify-between mt-1">
                <p className="text-xs text-gray-500">{formData.description.length}/4000</p>
                {fieldErrors.description && <p className="text-xs text-red-600 font-medium">{fieldErrors.description}</p>}
              </div>
            </div>

            {/* Marque */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Marque <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="marque"
                value={formData.marque}
                onChange={handleInputChange}
                placeholder="Ex: Nike, Zara"
                maxLength="100"
                className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                  fieldErrors.marque ? 'border-red-300 bg-red-50' : 'border-gray-300'
                }`}
              />
              {fieldErrors.marque && <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.marque}</p>}
            </div>

            {/* Catégorie & Taille */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Catégorie <span className="text-red-500">*</span>
                </label>
                <select
                  name="categorie"
                  value={formData.categorie}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                    fieldErrors.categorie ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                >
                  <option value="">Sélectionner</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                {fieldErrors.categorie && <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.categorie}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Taille <span className="text-red-500">*</span>
                </label>
                <select
                  name="taille"
                  value={formData.taille}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                    fieldErrors.taille ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                >
                  <option value="">Sélectionner</option>
                  {ALLOWED_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                {fieldErrors.taille && <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.taille}</p>}
              </div>
            </div>

            {/* État & Prix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  État <span className="text-red-500">*</span>
                </label>
                <select
                  name="etat"
                  value={formData.etat}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                    fieldErrors.etat ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                >
                  {ETAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.etat && <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.etat}</p>}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">
                  Prix (€) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="prix"
                  value={formData.prix}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                    fieldErrors.prix ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                />
                {fieldErrors.prix && <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.prix}</p>}
              </div>
            </div>

            {/* Optional fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Valeur échange (€)</label>
                <input
                  type="number"
                  name="valeurEchange"
                  value={formData.valeurEchange}
                  onChange={handleInputChange}
                  placeholder="Optionnel"
                  step="0.01"
                  min="0"
                  className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition ${
                    fieldErrors.valeurEchange ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                />
                {fieldErrors.valeurEchange && <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.valeurEchange}</p>}
              </div>

              <div className="flex items-end">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="disponibleEchange"
                    checked={formData.disponibleEchange}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                  />
                  <span className="ml-2 text-sm font-medium text-gray-900">Disponible à l'échange</span>
                </label>
              </div>
            </div>

            {/* Images */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                Images ({imagePreviews.length}/5) <span className="text-red-500">*</span>
              </label>
              <div className={`border-2 border-dashed rounded-lg p-6 hover:border-blue-400 transition cursor-pointer ${
                fieldErrors.images ? 'border-red-300 bg-red-50' : 'border-gray-300 bg-gray-50'
              }`}>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleImageSelect}
                  className="hidden"
                  id="image-input"
                  disabled={imagePreviews.length >= 5}
                />
                <label htmlFor="image-input" className={imagePreviews.length >= 5 ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}>
                  <div className="text-center">
                    <svg className="mx-auto h-12 w-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <p className="text-sm text-gray-700">Cliquez ou déposez vos images</p>
                    <p className="text-xs text-gray-500 mt-1">JPG, PNG • Max 5MB</p>
                  </div>
                </label>
              </div>
              {fieldErrors.images && <p className="text-xs text-red-600 font-medium mt-1">{fieldErrors.images}</p>}

              {/* Previews */}
              {imagePreviews.length > 0 && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {imagePreviews.map((img, idx) => (
                    <div key={idx} className="relative group">
                      <img src={img.preview} alt={`Preview ${idx}`} className="w-full h-24 object-cover rounded-lg" />
                      {img.existing && <div className="absolute top-1 right-1 bg-green-500 text-white px-2 py-1 rounded text-xs font-medium">Existant</div>}
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 rounded-lg flex items-center justify-center transition"
                      >
                        <span className="text-white text-2xl">×</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Progress */}
            {uploading && uploadProgress > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-700">Envoi...</p>
                  <span className="text-sm font-semibold text-blue-600">{uploadProgress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div className="bg-blue-600 h-2.5 rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }}></div>
                </div>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={uploading || !isFormValid()}
              className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition flex items-center justify-center ${
                uploading || !isFormValid() ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800'
              }`}
            >
              {uploading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Envoi...
                </>
              ) : isEditMode ? (
                'Modifier'
              ) : (
                'Ajouter'
              )}
            </button>

            {!isFormValid() && (
              <p className="text-xs text-gray-600 text-center">Veuillez corriger les erreurs ci-dessus</p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}

