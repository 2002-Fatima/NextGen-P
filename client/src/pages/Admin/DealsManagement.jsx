import React, { useState, useMemo } from 'react';
import {
  useGetDealsQuery,
  useCreateDealMutation,
  useUpdateDealMutation,
  useDeleteDealMutation,
} from '../../redux/api/dealApiSlice';
import { useGetAllProductsQuery } from '../../redux/api/productApiSlice';
import { useGetCategoriesQuery } from '../../redux/api/categoryApiSlice';
import { FiPlus, FiEdit, FiTrash2, FiEye, FiEyeOff, FiFilter, FiX, FiSearch, FiCheck } from 'react-icons/fi';
import { format, isAfter, isBefore, parseISO } from 'date-fns';

// Simple toast utility (replace with your own if you have one)
const Toast = ({ message, type, onClose }) => (
  <div className={`fixed top-4 right-4 z-50 px-4 py-2 rounded shadow-lg text-white ${type === 'error' ? 'bg-red-500' : 'bg-green-600'}`}>{message}<button className="ml-2" onClick={onClose}><FiX /></button></div>
);

// Confirm Modal
const ConfirmModal = ({ open, onClose, onConfirm, title, message }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-30">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-sm">
        <h2 className="text-lg font-bold mb-2">{title}</h2>
        <p className="mb-4">{message}</p>
        <div className="flex justify-end space-x-2">
          <button className="px-4 py-2 rounded bg-gray-200" onClick={onClose}>Cancel</button>
          <button className="px-4 py-2 rounded bg-red-600 text-white" onClick={onConfirm}>Delete</button>
        </div>
      </div>
    </div>
  );
};

// Deal Form Modal
const DealForm = ({ open, onClose, onSubmit, products, categories, initial, loading }) => {
  const emptyForm = {
    title: '',
    type: 'daily',
    products: [],
    discountType: 'percent',
    discountValue: '',
    startDate: '',
    endDate: '',
    isVisible: true,
  };

  const [form, setForm] = useState(initial || emptyForm);
  const [productSearch, setProductSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // ✅ Sync with new initial data on modal open or deal change
  React.useEffect(() => {
    setForm(initial || emptyForm);
  }, [initial, open]);

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type: inputType, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: inputType === 'checkbox' ? checked : value,
    }));
  };

  const handleProductSelect = (id) => {
    setForm((prev) => ({
      ...prev,
      products: prev.products.includes(id)
        ? prev.products.filter((pid) => pid !== id)
        : [...prev.products, id],
    }));
  };

  // Filter products based on search and category
  const filteredProducts = useMemo(() => {
    if (!products) return [];
    
    let filtered = products;
    
    // Filter by search term
    if (productSearch) {
      filtered = filtered.filter(p => 
        p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
        p._id.toLowerCase().includes(productSearch.toLowerCase())
      );
    }
    
    // Filter by category
    if (selectedCategory) {
      filtered = filtered.filter(p => 
        p.category?._id === selectedCategory || p.category === selectedCategory
      );
    }
    
    return filtered;
  }, [products, productSearch, selectedCategory]);

  // Select all products (for Global Sale)
  const handleSelectAllProducts = () => {
    setForm(prev => ({
      ...prev,
      products: products.map(p => p._id)
    }));
  };

  // Clear product selection
  const handleClearSelection = () => {
    setForm(prev => ({
      ...prev,
      products: []
    }));
  };

  // Select products by category
  const handleSelectByCategory = (categoryId) => {
    const categoryProducts = products.filter(p => 
      p.category?._id === categoryId || p.category === categoryId
    );
    setForm(prev => ({
      ...prev,
      products: categoryProducts.map(p => p._id)
    }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title) errs.title = 'Title required';
    if (!form.type) errs.type = 'Type required';
    if (!form.products.length) errs.products = 'Select at least one product';
    if (!form.discountType) errs.discountType = 'Discount type required';
    if (!form.discountValue || isNaN(form.discountValue) || Number(form.discountValue) <= 0) errs.discountValue = 'Enter a valid discount';
    if (!form.startDate) errs.startDate = 'Start date required';
    if (!form.endDate) errs.endDate = 'End date required';
    if (form.startDate && form.endDate && isAfter(parseISO(form.startDate), parseISO(form.endDate))) errs.endDate = 'End date must be after start date';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-30">
      <form className="bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onSubmit={handleSubmit}>
        <h2 className="text-xl font-bold mb-4">{initial ? 'Edit Deal' : 'Create Deal'}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium">Title</label>
            <input name="title" className="w-full border rounded px-2 py-1" value={form.title} onChange={handleChange} />
            {errors.title && <span className="text-red-500 text-xs">{errors.title}</span>}
          </div>
          <div>
            <label className="block font-medium">Type</label>
            <select name="type" className="w-full border rounded px-2 py-1" value={form.type} onChange={handleChange}>
              <option value="daily">Deal of the Day</option>
              <option value="hot">Hot Deal</option>
              <option value="sale">Global Sale</option>
            </select>
            {errors.type && <span className="text-red-500 text-xs">{errors.type}</span>}
          </div>
          
          {/* Product Selection Controls */}
          <div className="md:col-span-2">
            <div className="flex flex-wrap gap-2 mb-2">
              <button
                type="button"
                onClick={handleSelectAllProducts}
                className="px-3 py-1 bg-blue-100 text-blue-700 rounded text-sm hover:bg-blue-200"
              >
                Select All Products
              </button>
              <button
                type="button"
                onClick={handleClearSelection}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm hover:bg-gray-200"
              >
                Clear Selection
              </button>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  if (e.target.value) {
                    handleSelectByCategory(e.target.value);
                  }
                }}
                className="px-3 py-1 border rounded text-sm"
              >
                <option value="">Select by Category</option>
                {categories?.map(cat => (
                  <option key={cat._id} value={cat._id}>{cat.name}</option>
                ))}
              </select>
            </div>
            
            {/* Product Search */}
            <div className="relative mb-2">
              <FiSearch className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search products by name or ID..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full pl-8 pr-2 py-1 border rounded text-sm"
              />
            </div>
            
            <label className="block font-medium">Products ({form.products.length} selected)</label>
            <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto border rounded p-2">
              {filteredProducts?.map((p) => (
                <button
                  type="button"
                  key={p._id}
                  className={`px-2 py-1 rounded border text-sm flex items-center gap-1 ${
                    form.products.includes(p._id) 
                      ? 'bg-indigo-600 text-white' 
                      : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                  onClick={() => handleProductSelect(p._id)}
                >
                  {form.products.includes(p._id) && <FiCheck className="w-3 h-3" />}
                  {p.name}
                </button>
              ))}
              {filteredProducts?.length === 0 && (
                <span className="text-gray-500 text-sm">No products found</span>
              )}
            </div>
            {errors.products && <span className="text-red-500 text-xs">{errors.products}</span>}
          </div>
          
          <div>
            <label className="block font-medium">Discount Type</label>
            <select name="discountType" className="w-full border rounded px-2 py-1" value={form.discountType} onChange={handleChange}>
              <option value="percent">Percentage (%)</option>
              <option value="fixed">Fixed Price</option>
            </select>
            {errors.discountType && <span className="text-red-500 text-xs">{errors.discountType}</span>}
          </div>
          <div>
            <label className="block font-medium">Discount Value</label>
            <input name="discountValue" type="number" className="w-full border rounded px-2 py-1" value={form.discountValue} onChange={handleChange} />
            {errors.discountValue && <span className="text-red-500 text-xs">{errors.discountValue}</span>}
          </div>
          <div>
            <label className="block font-medium">Start Date</label>
            <input name="startDate" type="datetime-local" className="w-full border rounded px-2 py-1" value={form.startDate} onChange={handleChange} />
            {errors.startDate && <span className="text-red-500 text-xs">{errors.startDate}</span>}
          </div>
          <div>
            <label className="block font-medium">End Date</label>
            <input name="endDate" type="datetime-local" className="w-full border rounded px-2 py-1" value={form.endDate} onChange={handleChange} />
            {errors.endDate && <span className="text-red-500 text-xs">{errors.endDate}</span>}
          </div>
          <div className="flex items-center space-x-2 md:col-span-2">
            <input name="isVisible" type="checkbox" checked={form.isVisible} onChange={handleChange} id="isVisible" />
            <label htmlFor="isVisible" className="font-medium">Visible</label>
          </div>
        </div>
        <div className="flex justify-end space-x-2 mt-6">
          <button type="button" className="px-4 py-2 rounded bg-gray-200" onClick={onClose}>Cancel</button>
          <button type="submit" className="px-4 py-2 rounded bg-indigo-600 text-white" disabled={loading}>{loading ? 'Saving...' : (initial ? 'Update' : 'Create')}</button>
        </div>
      </form>
    </div>
  );
};

const typeLabels = { daily: 'Deal of the Day', hot: 'Hot Deal', sale: 'Global Sale' };

const DealsManagement = () => {
  // State
  const [showForm, setShowForm] = useState(false);
  const [editDeal, setEditDeal] = useState(null);
  const [deleteDeal, setDeleteDeal] = useState(null);
  const [toast, setToast] = useState(null);
  const [filters, setFilters] = useState({ type: '', status: '', date: '' });

  // Data
  const { data: deals = [], isLoading, isError, refetch } = useGetDealsQuery();
  const {
    data: products,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts
  } = useGetAllProductsQuery();
  const { data: categories = [] } = useGetCategoriesQuery();

  const [createDeal, { isLoading: creating }] = useCreateDealMutation();
  const [updateDeal, { isLoading: updating }] = useUpdateDealMutation();
  const [deleteDealMutation, { isLoading: deleting }] = useDeleteDealMutation();

  // Filtering
  const filteredDeals = useMemo(() => {
    return deals.filter((deal) => {
      let match = true;
      if (filters.type && deal.type !== filters.type) match = false;
      if (filters.status) {
        const now = new Date();
        const isActive = deal.isVisible && isBefore(parseISO(deal.startDate), now) && isAfter(parseISO(deal.endDate), now);
        if (filters.status === 'active' && !isActive) match = false;
        if (filters.status === 'inactive' && isActive) match = false;
      }
      if (filters.date) {
        const date = format(parseISO(filters.date), 'yyyy-MM-dd');
        const start = format(parseISO(deal.startDate), 'yyyy-MM-dd');
        const end = format(parseISO(deal.endDate), 'yyyy-MM-dd');
        if (date < start || date > end) match = false;
      }
      return match;
    });
  }, [deals, filters]);

  // Handlers
  const handleCreate = async (data) => {
    try {
      await createDeal(data).unwrap();
      setShowForm(false);
      setToast({ message: 'Deal created!', type: 'success' });
    } catch (e) {
      setToast({ message: e.data?.message || 'Create failed', type: 'error' });
    }
  };
  const handleEdit = async (data) => {
    try {
      await updateDeal({ id: editDeal._id, ...data }).unwrap();
      setEditDeal(null);
      setToast({ message: 'Deal updated!', type: 'success' });
    } catch (e) {
      setToast({ message: e.data?.message || 'Update failed', type: 'error' });
    }
  };
  const handleDelete = async () => {
    try {
      await deleteDealMutation(deleteDeal._id).unwrap();
      setDeleteDeal(null);
      setToast({ message: 'Deal deleted!', type: 'success' });
    } catch (e) {
      setToast({ message: e.data?.message || 'Delete failed', type: 'error' });
    }
  };
  const handleToggleVisibility = async (deal) => {
    try {
      await updateDeal({ id: deal._id, isVisible: !deal.isVisible }).unwrap();
      setToast({ message: 'Visibility updated!', type: 'success' });
    } catch (e) {
      setToast({ message: e.data?.message || 'Update failed', type: 'error' });
    }
  };

  // UI
  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
        <h1 className="text-2xl font-bold">Manage Deals & Sales</h1>
        <button
          className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          onClick={() => setShowForm(true)}
        >
          <FiPlus className="mr-2" /> Create Deal
        </button>
      </div>
      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        <div>
          <label className="mr-1 font-medium">Type:</label>
          <select className="border rounded px-2 py-1" value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}>
            <option value="">All</option>
            <option value="daily">Deal of the Day</option>
            <option value="hot">Hot Deal</option>
            <option value="sale">Global Sale</option>
          </select>
        </div>
        <div>
          <label className="mr-1 font-medium">Status:</label>
          <select className="border rounded px-2 py-1" value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <div>
          <label className="mr-1 font-medium">Date:</label>
          <input type="date" className="border rounded px-2 py-1" value={filters.date} onChange={e => setFilters(f => ({ ...f, date: e.target.value }))} />
        </div>
        <button className="ml-2 px-2 py-1 bg-gray-200 rounded" onClick={() => setFilters({ type: '', status: '', date: '' })}><FiFilter className="inline" /> Reset</button>
      </div>
      {/* Table */}
      <div className="overflow-x-auto bg-white rounded shadow">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left">Title</th>
              <th className="px-4 py-2 text-left">Type</th>
              <th className="px-4 py-2 text-left">Products</th>
              <th className="px-4 py-2 text-left">Discount</th>
              <th className="px-4 py-2 text-left">Duration</th>
              <th className="px-4 py-2 text-left">Visible</th>
              <th className="px-4 py-2 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="text-center py-8">Loading...</td></tr>
            ) : isError ? (
              <tr><td colSpan={7} className="text-center py-8 text-red-500">Failed to load deals.</td></tr>
            ) : !filteredDeals.length ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-500">No deals found.</td></tr>
            ) : filteredDeals.map((deal) => (
              <tr key={deal._id} className="hover:bg-gray-50">
                <td className="px-4 py-2 font-medium">{deal.title}</td>
                <td className="px-4 py-2">{typeLabels[deal.type]}</td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap gap-1">
                    {deal.products.map((p) => (
                      <span key={p._id} className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-xs">{p.name}</span>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-2">
                  {deal.discountType === 'percent'
                    ? `${deal.discountValue}%`
                    : `Fixed: $${deal.discountValue}`}
                </td>
                <td className="px-4 py-2">
                  <span className="block text-xs">{format(parseISO(deal.startDate), 'yyyy-MM-dd HH:mm')}</span>
                  <span className="block text-xs">{format(parseISO(deal.endDate), 'yyyy-MM-dd HH:mm')}</span>
                </td>
                <td className="px-4 py-2">
                  <button
                    className={`rounded-full p-1 ${deal.isVisible ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}
                    onClick={() => handleToggleVisibility(deal)}
                    title={deal.isVisible ? 'Hide' : 'Show'}
                  >
                    {deal.isVisible ? <FiEye /> : <FiEyeOff />}
                  </button>
                </td>
                <td className="px-4 py-2 space-x-2">
                  <button className="inline p-1 text-indigo-600 hover:bg-indigo-50 rounded" onClick={() =>
                    setEditDeal({
                      ...deal,
                      products: deal.products.map((p) => p._id) // normalize selected ids
                    })
                  }
                    title="Edit"><FiEdit /></button>
                  <button className="inline p-1 text-red-600 hover:bg-red-50 rounded" onClick={() => setDeleteDeal(deal)} title="Delete"><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Modals */}
      <DealForm
        open={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleCreate}
        products={products}
        categories={categories}
        loading={creating || productsLoading}
      />

      <DealForm
        open={!!editDeal}
        onClose={() => setEditDeal(null)}
        onSubmit={handleEdit}
        products={products}
        categories={categories}
        initial={editDeal}
        loading={updating}
      />

      <ConfirmModal
        open={!!deleteDeal}
        onClose={() => setDeleteDeal(null)}
        onConfirm={handleDelete}
        title="Delete Deal"
        message={`Are you sure you want to delete "${deleteDeal?.title}"? This cannot be undone.`}
      />
      {/* Toast */}
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
};

export default DealsManagement; 