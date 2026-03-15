import React, { useState, useMemo, useCallback, useRef } from 'react';
import ProductCard from '../components/ProductCard';
import BarcodeScanner from '../components/BarcodeScanner';
import productDatabase from '../data/productDatabase';
import { addProductEvent, getProductEvents, removeProductEvent, savePendingProduct, getPendingProducts } from '../utils/storage';
import { getToday } from '../utils/dateUtils';
import { fetchByBarcode, searchProducts, searchBeautyProducts } from '../services/productApi';
import { FREQUENCY_OPTIONS } from '../scoring/edcScoring';
import { Camera, Search, AlertTriangle, X, ChevronDown, ChevronUp } from 'lucide-react';

export default function ProductScan() {
    const today = getToday();
    const [search, setSearch] = useState('');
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
    const [showFreqPicker, setShowFreqPicker] = useState(false);

    // Submit form
    const [submitForm, setSubmitForm] = useState({ name: '', brand: '', ingredients: '', category: 'personal-care' });

    // Show local products only when searching
    const [showLocalProducts, setShowLocalProducts] = useState(false);
    const filtered = useMemo(() => {
        if (!search.trim()) return [];
        return productDatabase.filter(p => {
            return p.name.toLowerCase().includes(search.toLowerCase()) ||
                p.brand.toLowerCase().includes(search.toLowerCase()) ||
                p.ingredients.toLowerCase().includes(search.toLowerCase());
        }).slice(0, 20);
    }, [search]);

    const pendingProducts = useMemo(() => getPendingProducts(), [todayProducts]); // eslint-disable-line

    const handleBarcodeLookup = useCallback(async (code) => {
        const target = (code || barcode).trim();
        if (!target) return;
        setBarcodeLoading(true);
        setBarcodeResult(null);
        setShowSubmitForm(false);
        setSearch('');
        setApiResults([]);

        const result = await fetchByBarcode(target);
        setBarcodeResult(result);
        setBarcodeLoading(false);

        if (!result.product && !result.error) {
            setShowSubmitForm(true);
        }
    }, [barcode]);

    const handleSearchChange = useCallback((value) => {
        setSearch(value);
        setApiError(null);
        setBarcodeResult(null);
        setShowSubmitForm(false);

        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);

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

    const handleAdd = (product) => {
        const adapted = {
            ...product,
            ingredients: product.ingredients || product.ingredients_text || '',
            name: product.name || product.product_name || 'Unknown',
        };
        addProductEvent(today, { product: adapted, frequency: selectedFrequency, addedAt: new Date().toISOString() });
        setTodayProducts(getProductEvents(today));
        setBarcodeResult(null);
        setSearch('');
        setApiResults([]);
        setBarcode('');
    };

    const handleRemove = (index) => {
        removeProductEvent(today, index);
        setTodayProducts(getProductEvents(today));
    };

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

    const handleScan = (code) => {
        setShowScanner(false);
        setBarcode(code);
        handleBarcodeLookup(code);
    };

    const clearAll = () => {
        setBarcodeResult(null);
        setShowSubmitForm(false);
        setSearch('');
        setApiResults([]);
        setBarcode('');
    };

    const isShowingResults = barcodeResult || showSubmitForm || apiResults.length > 0 || filtered.length > 0 || barcodeLoading || apiLoading;

    return (
        <div className="scan-page">
            {/* Camera scanner overlay */}
            {showScanner && (
                <BarcodeScanner onScan={handleScan} onClose={() => setShowScanner(false)} />
            )}

            {/* ===== Hero section ===== */}
            {!isShowingResults && (
                <div className="scan-hero">
                    <h1 className="scan-title">Scan a Product</h1>
                    <p className="scan-subtitle">Check how it affects your hormones</p>

                    <button className="scan-camera-btn" onClick={() => setShowScanner(true)}>
                        <Camera size={32} />
                        <span>Scan Barcode</span>
                    </button>
                </div>
            )}

            {/* ===== Search / Barcode row ===== */}
            <div className="scan-search-bar">
                <div className="scan-search-inner">
                    <Search size={16} className="scan-search-icon" />
                    <input
                        className="scan-search-input"
                        type="text"
                        inputMode="search"
                        placeholder="Search product or enter barcode..."
                        value={search || barcode}
                        onChange={(e) => {
                            const v = e.target.value;
                            // If purely numeric and looks like barcode
                            if (/^\d+$/.test(v.trim()) && v.trim().length > 6) {
                                setBarcode(v);
                                setSearch('');
                            } else {
                                setSearch(v);
                                setBarcode('');
                            }
                            handleSearchChange(v);
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && barcode.trim()) handleBarcodeLookup();
                        }}
                    />
                    {(search || barcode) && (
                        <button className="scan-clear-btn" onClick={clearAll}>
                            <X size={14} />
                        </button>
                    )}
                    <button className="scan-camera-pill" onClick={() => setShowScanner(true)} title="Scan barcode">
                        <Camera size={16} />
                    </button>
                </div>
            </div>

            {/* ===== Frequency pill ===== */}
            <div className="scan-freq-row">
                <span className="scan-freq-label">Frequency:</span>
                <button className="scan-freq-pill" onClick={() => setShowFreqPicker(f => !f)}>
                    {FREQUENCY_OPTIONS.find(f => f.value === selectedFrequency)?.label}
                    {showFreqPicker ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
            </div>
            {showFreqPicker && (
                <div className="scan-freq-options">
                    {FREQUENCY_OPTIONS.map(({ value, label }) => (
                        <button
                            key={value}
                            className={`scan-freq-option ${selectedFrequency === value ? 'active' : ''}`}
                            onClick={() => { setSelectedFrequency(value); setShowFreqPicker(false); }}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            )}

            {/* ===== Results area ===== */}
            <div className="scan-results">

                {/* Loading */}
                {(barcodeLoading || apiLoading) && (
                    <div className="scan-loading">
                        <div className="spinner" />
                        <span>Looking up product…</span>
                    </div>
                )}

                {/* Error */}
                {apiError && (
                    <div className="error-message">
                        <AlertTriangle size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
                        {apiError}
                    </div>
                )}

                {/* Barcode error */}
                {barcodeResult?.error && (
                    <div className="error-message">
                        <AlertTriangle size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
                        {barcodeResult.error}
                    </div>
                )}

                {/* Barcode result */}
                {barcodeResult?.product && (
                    <div className="fade-in">
                        <p className="scan-section-label">Found product</p>
                        <ProductCard
                            product={barcodeResult.product}
                            onAdd={handleAdd}
                            expanded={true}
                            showDetails={() => { }}
                            frequency={selectedFrequency}
                        />
                    </div>
                )}

                {/* Submit form */}
                {showSubmitForm && (
                    <div className="fade-in">
                        <div className="not-found-card">
                            <div className="not-found-icon"><Search size={28} /></div>
                            <div className="not-found-title">Not in our database</div>
                            <div className="not-found-sub">Barcode <strong>{barcode}</strong> — add it manually below.</div>
                            <div className="submit-form">
                                <input className="text-input" type="text" placeholder="Product name *"
                                    value={submitForm.name} onChange={e => setSubmitForm(f => ({ ...f, name: e.target.value }))} />
                                <input className="text-input" type="text" placeholder="Brand"
                                    value={submitForm.brand} onChange={e => setSubmitForm(f => ({ ...f, brand: e.target.value }))} style={{ marginTop: 8 }} />
                                <select className="text-input" value={submitForm.category}
                                    onChange={e => setSubmitForm(f => ({ ...f, category: e.target.value }))} style={{ marginTop: 8 }}>
                                    <option value="personal-care">Personal Care</option>
                                    <option value="food">Food</option>
                                    <option value="household">Household</option>
                                    <option value="baby-care">Baby Care</option>
                                    <option value="food-packaging">Food Packaging</option>
                                </select>
                                <textarea className="text-input" rows={3} placeholder="Ingredients list (optional)"
                                    value={submitForm.ingredients} onChange={e => setSubmitForm(f => ({ ...f, ingredients: e.target.value }))} style={{ marginTop: 8 }} />
                                <button className="btn btn-primary btn-block" onClick={handleSubmit}
                                    disabled={!submitForm.name.trim()} style={{ marginTop: 12, opacity: submitForm.name.trim() ? 1 : 0.4 }}>
                                    Save Product
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* API search results */}
                {apiResults.length > 0 && (
                    <div className="fade-in">
                        <p className="scan-section-label">Search results</p>
                        {apiResults.map((product, i) => (
                            <ProductCard
                                key={product.id || i}
                                product={product}
                                onAdd={handleAdd}
                                expanded={expandedProduct === (product.id || i)}
                                showDetails={() => setExpandedProduct(expandedProduct === (product.id || i) ? null : (product.id || i))}
                                frequency={selectedFrequency}
                            />
                        ))}
                    </div>
                )}

                {/* Local search results */}
                {filtered.length > 0 && apiResults.length === 0 && (
                    <div className="fade-in">
                        <p className="scan-section-label">From local database</p>
                        {filtered.map(product => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onAdd={handleAdd}
                                expanded={expandedProduct === product.id}
                                showDetails={() => setExpandedProduct(expandedProduct === product.id ? null : product.id)}
                                frequency={selectedFrequency}
                            />
                        ))}
                    </div>
                )}

                {/* Today's logged products */}
                {todayProducts.length > 0 && !isShowingResults && (
                    <div>
                        <p className="scan-section-label">Today's products ({todayProducts.length})</p>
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

                {/* Show today's products alongside search */}
                {todayProducts.length > 0 && isShowingResults && !barcodeResult && !showSubmitForm && (
                    <div style={{ marginTop: 8 }}>
                        <button className="scan-toggle-btn" onClick={() => setShowLocalProducts(v => !v)}>
                            {showLocalProducts ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            Today's {todayProducts.length} logged product{todayProducts.length !== 1 ? 's' : ''}
                        </button>
                        {showLocalProducts && todayProducts.map((event, i) => (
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
            </div>
        </div>
    );
}
