import { useState } from 'react';
import { ImagePlus, Save } from 'lucide-react';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { uploadMenuImage } from '../../services/menu.service';

export function MenuForm({
  initialValues = null,
  restaurants = [],
  categories = [],
  isEdit = false,
  onSubmit,
  onCancel,
  submitting = false,
}) {
  const [form, setForm] = useState({
    restaurantId: initialValues?.restaurantId || restaurants[0]?.id || '',
    categoryId: initialValues?.categoryId || categories[0]?.id || '',
    name: initialValues?.name || '',
    description: initialValues?.description || '',
    price: initialValues?.price ?? '',
    stock: initialValues?.stock ?? 0,
    isAvailable: initialValues?.isAvailable ?? true,
    imageUrl: initialValues?.imageUrl || '',
    imagePublicId: initialValues?.imagePublicId || '',
  });
  const [error, setError] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5MB.');
      return;
    }

    setError('');
    setUploadingImage(true);
    try {
      const response = await uploadMenuImage(file);
      updateField('imageUrl', response.data.imageUrl);
      updateField('imagePublicId', response.data.imagePublicId);
    } catch (err) {
      setError(err.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!isEdit && !form.restaurantId) {
      setError('Please select a restaurant.');
      return;
    }
    if (!form.categoryId) {
      setError('Please select a category.');
      return;
    }
    if (form.name.trim().length < 2) {
      setError('Menu name must be at least 2 characters.');
      return;
    }
    const numericPrice = Number(form.price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Price must be greater than 0.');
      return;
    }
    const numericStock = Number(form.stock);
    if (!Number.isInteger(numericStock) || numericStock < 0) {
      setError('Stock must be a whole number of 0 or greater.');
      return;
    }

    try {
      await onSubmit({
        ...(!isEdit ? { restaurantId: form.restaurantId } : {}),
        categoryId: form.categoryId,
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        price: numericPrice,
        stock: numericStock,
        isAvailable: Boolean(form.isAvailable),
        imageUrl: form.imageUrl.trim() || null,
        imagePublicId: form.imagePublicId.trim() || null,
      });
    } catch (err) {
      setError(err.message || 'Failed to save menu item.');
    }
  }

  return (
    <Card className="p-6">
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!isEdit && (
          <div>
            <label
              htmlFor="menu-restaurant"
              className="mb-1.5 block text-sm font-semibold text-navy"
            >
              Restaurant
            </label>
            <select
              id="menu-restaurant"
              value={form.restaurantId}
              onChange={(e) => updateField('restaurantId', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select a restaurant</option>
              {restaurants.map((rest) => (
                <option key={rest.id} value={rest.id}>
                  {rest.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label
            htmlFor="menu-category"
            className="mb-1.5 block text-sm font-semibold text-navy"
          >
            Category
          </label>
          <select
            id="menu-category"
            value={form.categoryId}
            onChange={(e) => updateField('categoryId', e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Select a category</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="menu-name"
            className="mb-1.5 block text-sm font-semibold text-navy"
          >
            Menu Item Name
          </label>
          <input
            id="menu-name"
            type="text"
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="e.g. Nasi Goreng Spesial"
            className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            required
          />
        </div>

        <div>
          <label
            htmlFor="menu-description"
            className="mb-1.5 block text-sm font-semibold text-navy"
          >
            Description
          </label>
          <textarea
            id="menu-description"
            rows={3}
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
            placeholder="Describe ingredients, portion size, or spice level..."
            className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="menu-price"
              className="mb-1.5 block text-sm font-semibold text-navy"
            >
              Price (IDR)
            </label>
            <input
              id="menu-price"
              type="number"
              min="1"
              step="100"
              value={form.price}
              onChange={(e) => updateField('price', e.target.value)}
              placeholder="35000"
              className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>

          <div>
            <label
              htmlFor="menu-stock"
              className="mb-1.5 block text-sm font-semibold text-navy"
            >
              Stock
            </label>
            <input
              id="menu-stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={(e) => updateField('stock', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-cream/60 px-3.5 py-2.5 text-sm text-navy focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              required
            />
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-orange-100 bg-cream/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="menu-image-file"
              className="inline-flex items-center gap-2 text-sm font-semibold text-navy"
            >
              <ImagePlus className="h-4 w-4 text-primary" />
              Food Image (Cloudinary Upload or URL)
            </label>
            {uploadingImage && (
              <span className="text-xs font-semibold text-primary">Uploading...</span>
            )}
          </div>
          <input
            id="menu-image-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploadingImage}
            className="block w-full text-xs text-navy-muted file:mr-3 file:rounded-lg file:border-0 file:bg-primary-light file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary-dark hover:file:bg-orange-200"
          />
          <input
            id="menu-image-url"
            type="url"
            value={form.imageUrl}
            onChange={(e) => updateField('imageUrl', e.target.value)}
            placeholder="https://res.cloudinary.com/..."
            aria-label="Image URL"
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-navy focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          {form.imageUrl && (
            <img
              src={form.imageUrl}
              alt="Menu preview"
              className="mt-2 h-28 w-44 rounded-xl object-cover ring-1 ring-orange-100"
            />
          )}
        </div>

        <label className="flex items-center gap-2.5 text-sm font-semibold text-navy">
          <input
            type="checkbox"
            checked={Boolean(form.isAvailable)}
            onChange={(e) => updateField('isAvailable', e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
          />
          Available for ordering
        </label>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={submitting || uploadingImage}>
            <Save className="h-4 w-4" />
            {submitting
              ? 'Saving...'
              : isEdit
                ? 'Update Menu Item'
                : 'Create Menu Item'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
