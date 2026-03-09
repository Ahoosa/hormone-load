import React, { useState, useMemo, useCallback, useRef } from 'react';
import ProductCard from '../components/ProductCard';
import BarcodeScanner from '../components/BarcodeScanner';
import productDatabase from '../data/productDatabase';
import { addProductEvent, getProductEvents, removeProductEvent, savePendingProduct, getPendingProducts } from '../utils/storage';
import { getToday } from '../utils/dateUtils';
import { fetchByBarcode, searchProducts, searchBeautyProducts } from '../services/productApi';
import { FREQUENCY_OPTIONS } from '../scoring/edcScoring';
import { Camera, Search, AlertTriangle, Globe, ClipboardList, User, Package, Clock } from 'lucide-react';

export default function ProductScan() {
    const today = getToday();
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');
    const [expandedProduct, setExpandedProduct] = useState(null);
    const [todayProducts, setTodayProducts] = useState(getProductEvents(today));

    // Barcode lookup state
    const [barcode, setBarcode] = useState('');
    const [barcodeLoading, setBarcodeLoading] = useState(false);
    const [barcodeResult, setBarcodeResult] = useState(null);
    const [showSubmitForm, setShowSubmitForm] = useState(false);
    const [showScanner, setShowScanner] = useState(false);

    // API search state
    const [apiResults, setApiResults] = useState([]);
    const [apiLoading, setApiLoading] = useState(false);
    const [apiError, setApiError] = useState(null);
    const searchTimerRef = useRef(null);

    // Frequency selection
    const [selectedFrequency, setSelectedFrequency] = useState('daily');

    // User submission form state
    const [submitForm, setSubmitForm] = useState({
        name: '', brand: '', ingredients: '', category: 'personal-care',
    });

    const categories = [
        { value: 'all', label: 'All' },
        { value: 'personal-care', label: 'Personal Care' },
        { value: 'household', label: 'Household' },
        { value: 'food-packaging', label: 'Food Packaging' },
        { value: 'food', label: 'Food' },
        { value: 'baby-care', label: 'Baby Care' },
    ];

    // Filter local products
    const filtered = useMemo(() => {
        return productDatabase.filter(p => {
            const matchesSearch = search === '' ||
                p.name.toLowerCase().includes(search.toLowerCase()) ||
                p.brand.toLowerCase().includes(search.toLowerCase()) ||
                p.ingredients.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = category === 'all' || p.category === category;
            return matchesSearch && matchesCategory;
        });
    }, [search, category]);

    // Pending user-submitted products
    const pendingProducts = useMemo(() => getPendingProducts(), [todayProducts]); // eslint-disable-line

    // ========== Barcode Lookup ==========
    const handleBarcodeLookup = useCallback(async () => {
        if (!barcode.trim()) return;
        setBarcodeLoading(true);
        setBarcodeResult(null);
        setShowSubmitForm(false);

        const result = await fetchByBarcode(barcode);
        setBarcodeResult(result);
        setBarcodeLoading(false);

        if (!result.product && !result.error) {
            setShowSubmitForm(true);
            setSubmitForm(f => ({ ...f, name: '', brand: '', ingredients: '' }));
        }
    }, [barcode]);

    // ========== API Text Search (debounced, 500ms) ==========
    const handleSearchChange = useCallback((value) => {
        setSearch(value);
        setApiError(null);

        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);

        // Only do API search if user typed 3+ chars
        if (value.trim().length >= 3) {
            searchTimerRef.current = setTimeout(async () => {
                setApiLoading(true);
                const [foodRes, beautyRes] = await Promise.all([
                    searchProducts(value, 5),
                    searchBeautyProducts(value, 5),
                ]);
                setApiLoading(false);

                const combined = [...(foodRes.products || []), ...(beautyRes.products || [])];
                setApiResults(combined);

                if (foodRes.error) setApiError(foodRes.error);
                else if (beautyRes.error) setApiError(beautyRes.error);
            }, 500);
        } else {
            setApiResults([]);
        }
    }, []);

    // ========== Add / Remove Products ==========
    const handleAdd = (product) => {
        // Adapt API product shape to the format edcScoring expects
        const adapted = {
            ...product,
            ingredients: product.ingredients || product.ingredients_text || '',
            name: product.name || product.product_name || 'Unknown',
        };
        addProductEvent(today, { product: adapted, frequency: selectedFrequency, addedAt: new Date().toISOString() });
        setTodayProducts(getProductEvents(today));
    };

    const handleRemove = (index) => {
        removeProductEvent(today, index);
        setTodayProducts(getProductEvents(today));
    };

    // ========== User Submission ==========
    const handleSubmit = () => {
        if (!submitForm.name.trim()) return;
        const product = savePendingProduct({
            barcode: barcode.trim(),
            name: submitForm.name.trim(),
            brand: submitForm.brand.trim(),
            ingredients: submitForm.ingredients.trim(),
            category: submitForm.category,
            image_url: null,
        });
        setBarcodeResult({ product, source: 'user', fromCache: false, error: null });
        setShowSubmitForm(false);
    };

    return (
        <div className="page">
            {/* Camera scanner overlay */}
            {showScanner && (
                <BarcodeScanner
                    onScan={(code) => {
                        setShowScanner(false);
                        setBarcode(code);
                        // Auto-trigger lookup
                        setBarcodeLoading(true);
                        setBarcodeResult(null);
                        setShowSubmitForm(false);
                        fetchByBarcode(code).then((result) => {
                            setBarcodeLoading(false);
                            if (result.product) {
                                setBarcodeResult(result);
                            } else if (!result.error) {
                                setShowSubmitForm(true);
                            } else {
                                setBarcodeResult(result);
                            }
                        });
                    }}
                    onClose={() => setShowScanner(false)}
                />
            )}
            <div className="page-header">
                <h1 className="page-title">Products</h1>
                <p className="page-subtitle">Scan barcodes or search to check hormone impact</p>
            </div>

            {/* Usage frequency selector */}
            <div className="card frequency-selector" style={{ marginBottom: 16 }}>
                <div className="card-title"><Clock size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Usage Frequency</div>
                <div className="chip-group">
                    {FREQUENCY_OPTIONS.map(({ value, label }) => (
                        <div
                            key={value}
                            className={`chip ${selectedFrequency === value ? 'active' : ''}`}
                            onClick={() => setSelectedFrequency(value)}
                        >
                            {label}
                        </div>
                    ))}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                    How often do you use the product you're about to add? This adjusts the impact score.
                </div>
            </div>

            {/* ===== Barcode Lookup ===== */}
            <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-title"><Camera size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Barcode Lookup</div>
                <div className="barcode-row">
                    <input
                        className="barcode-input"
                        type="text"
                        inputMode="numeric"
                        placeholder="Enter barcode number..."
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleBarcodeLookup()}
                    />
                    <div className="barcode-actions">
                        <button
                            className="btn btn-secondary btn-icon"
                            onClick={() => setShowScanner(true)}
                            title="Scan with camera"
                        >
                            <Camera size={18} />
                        </button>
                        <button
                            className="btn btn-primary"
                            onClick={handleBarcodeLookup}
                            disabled={barcodeLoading || !barcode.trim()}
                            style={{ opacity: barcodeLoading || !barcode.trim() ? 0.5 : 1 }}
                        >
                            {barcodeLoading ? '...' : 'Look Up'}
                        </button>
                    </div>
                </div>

                {/* Barcode result */}
                {barcodeResult && barcodeResult.product && (
                    <div className="fade-in" style={{ marginTop: 12 }}>
                        <ProductCard
                            product={barcodeResult.product}
                            onAdd={handleAdd}
                            expanded={true}
                            showDetails={() => { }}
                        />

                    </div>
                )}

                {barcodeResult && barcodeResult.error && (
                    <div className="error-message fade-in" style={{ marginTop: 12 }}>
                        <AlertTriangle size={14} style={{ marginRight: 4, verticalAlign: -2 }} />{barcodeResult.error}
                    </div>
                )}

                {/* Not found → submission form */}
                {showSubmitForm && (
                    <div className="fade-in" style={{ marginTop: 12 }}>
                        <div className="not-found-card">
                            <div style={{ marginBottom: 8 }}><Search size={32} color="var(--text-muted)" /></div>
                            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                                Product not found in databases
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
                                Barcode <strong>{barcode}</strong> isn't in our database yet.
                                You can add it manually below.
                            </div>

                            <div className="submit-form">
                                <div className="input-group">
                                    <label className="input-label">Product name *</label>
                                    <input
                                        className="text-input"
                                        type="text"
                                        placeholder="e.g. Daily Moisturizer SPF 30"
                                        value={submitForm.name}
                                        onChange={(e) => setSubmitForm(f => ({ ...f, name: e.target.value }))}
                                    />
                                </div>
                                <div className="input-group">
                                    <label className="input-label">Brand</label>
                                    <input
                                        className="text-input"
                                        type="text"
                                        placeholder="e.g. SunGlow"
                                        value={submitForm.brand}
                                        onChange={(e) => setSubmitForm(f => ({ ...f, brand: e.target.value }))}
                                    />
                                </div>
                                <div className="input-group">
                                    <label className="input-label">Category</label>
                                    <div className="chip-group" style={{ marginTop: 4 }}>
                                        {[
                                            { v: 'personal-care', l: 'Personal Care' },
                                            { v: 'food', l: 'Food' },
                                            { v: 'household', l: 'Household' },
                                            { v: 'baby-care', l: 'Baby' },
                                        ].map(({ v, l }) => (
                                            <div
                                                key={v}
                                                className={`chip ${submitForm.category === v ? 'active' : ''}`}
                                                onClick={() => setSubmitForm(f => ({ ...f, category: v }))}
                                            >
                                                {l}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="input-group">
                                    <label className="input-label">Ingredients text</label>
                                    <textarea
                                        className="text-input"
                                        rows={3}
                                        placeholder="Paste or type ingredients list..."
                                        value={submitForm.ingredients}
                                        onChange={(e) => setSubmitForm(f => ({ ...f, ingredients: e.target.value }))}
                                    />
                                </div>
                                <button
                                    className="btn btn-primary btn-block"
                                    onClick={handleSubmit}
                                    disabled={!submitForm.name.trim()}
                                    style={{ opacity: submitForm.name.trim() ? 1 : 0.4, marginTop: 8 }}
                                >
                                    Save Product
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* ===== Text Search ===== */}
            <div className="search-container">
                <span className="search-icon"><Search size={16} /></span>
                <input
                    className="search-input"
                    type="text"
                    placeholder="Search by name, brand, or ingredient..."
                    value={search}
                    onChange={(e) => handleSearchChange(e.target.value)}
                />
            </div>

            {/* Category filter */}
            <div className="filter-bar">
                {categories.map(c => (
                    <div
                        key={c.value}
                        className={`chip ${category === c.value ? 'active' : ''}`}
                        onClick={() => setCategory(c.value)}
                    >
                        {c.label}
                    </div>
                ))}
            </div>

            {/* API search results */}
            {apiLoading && (
                <div className="loading-indicator">
                    <div className="spinner" />
                    <span>Searching databases...</span>
                </div>
            )}

            {apiError && (
                <div className="error-message" style={{ marginBottom: 12 }}>
                    <AlertTriangle size={14} style={{ marginRight: 4, verticalAlign: -2 }} />{apiError}
                </div>
            )}

            {apiResults.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div className="card-title">
                        <Globe size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Database Results ({apiResults.length})
                    </div>
                    {apiResults.map((product, i) => (
                        <div key={product.id || i} style={{ position: 'relative' }}>
                            <ProductCard
                                product={product}
                                onAdd={handleAdd}
                                expanded={expandedProduct === product.id}
                                showDetails={() => setExpandedProduct(
                                    expandedProduct === product.id ? null : product.id
                                )}
                            />
                            <div className="source-attribution">
                                {product.nova_group && <span className="badge badge-nova">NOVA {product.nova_group}</span>}
                                {product.additives_tags?.length > 0 && (
                                    <span className="badge badge-additives">{product.additives_tags.length} additives</span>
                                )}
                            </div>
                        </div>
                    ))}

                </div>
            )}

            {/* Today's products */}
            {todayProducts.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div className="card-title"><ClipboardList size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Today's Products ({todayProducts.length})</div>
                    {todayProducts.map((event, i) => (
                        <ProductCard
                            key={i}
                            product={event.product}
                            frequency={event.frequency || 'daily'}
                            onRemove={() => handleRemove(i)}
                            expanded={false}
                        />
                    ))}
                </div>
            )}

            {/* User-submitted products */}
            {pendingProducts.length > 0 && (
                <div style={{ marginBottom: 20 }}>
                    <div className="card-title"><User size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Your Submitted Products ({pendingProducts.length})</div>
                    {pendingProducts.map((product) => (
                        <ProductCard
                            key={product.id}
                            product={product}
                            onAdd={handleAdd}
                            expanded={expandedProduct === product.id}
                            showDetails={() => setExpandedProduct(
                                expandedProduct === product.id ? null : product.id
                            )}
                        />
                    ))}
                </div>
            )}

            {/* Local products */}
            <div className="card-title">
                <Package size={14} style={{ marginRight: 6, verticalAlign: -2 }} />Built-in Products ({filtered.length})
            </div>
            {filtered.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon"><Search size={32} color="var(--text-muted)" /></div>
                    <div className="empty-state-text">No products found matching your search.</div>
                </div>
            ) : (
                filtered.map(product => (
                    <ProductCard
                        key={product.id}
                        product={product}
                        onAdd={handleAdd}
                        expanded={expandedProduct === product.id}
                        showDetails={() => setExpandedProduct(
                            expandedProduct === product.id ? null : product.id
                        )}
                    />
                ))
            )}

            <div className="disclaimer">
                Hormone impact scores are based on known ingredient-hormone associations.
                Actual impact depends on dose, exposure route, frequency, and individual biology.
            </div>
        </div>
    );
}
