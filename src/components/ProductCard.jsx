import React from 'react';
import { getProductScore, FREQUENCY_OPTIONS } from '../scoring/edcScoring';

export default function ProductCard({ product, onAdd, onRemove, showDetails, expanded, frequency = 'daily' }) {
    // Normalize ingredient field for scoring (API products use ingredients_text or ingredients)
    const scoringProduct = {
        ...product,
        ingredients: product.ingredients || product.ingredients_text || '',
    };
    const { score, matches, foodExplanations } = getProductScore(scoringProduct, frequency);

    const freqOption = FREQUENCY_OPTIONS.find(f => f.value === frequency);

    const scoreBadgeClass = score >= 80 ? 'good' : score >= 50 ? 'ok' : 'bad';
    const categoryLabels = {
        'personal-care': '🧴 Personal Care',
        'household': '🏠 Household',
        'food-packaging': '🍱 Food Packaging',
        'food': '🥗 Food',
        'baby-care': '👶 Baby Care',
    };

    const ingredientText = product.ingredients || product.ingredients_text || '';

    return (
        <div className="product-card" onClick={showDetails}>
            <div className="product-header">
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="product-name">{product.name || product.product_name || 'Unknown'}</div>
                    <div className="product-brand">{product.brand || product.brands || ''}</div>
                </div>
                <div className={`product-score-badge ${scoreBadgeClass}`}>
                    {score}
                </div>
            </div>

            <div className="product-category">
                {categoryLabels[product.category] || product.category || 'Unknown'}
                {product.isLeaveOn && ' · Leave-on'}
                {frequency !== 'daily' && freqOption && (
                    <span className="frequency-label">{freqOption.emoji} {freqOption.label}</span>
                )}
            </div>

            {/* NOVA group badge for food products */}
            {product.nova_group && (
                <div className="nova-badge" style={{ marginTop: 6 }}>
                    <span className={`badge badge-nova nova-${product.nova_group}`}>
                        NOVA {product.nova_group}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--text-muted)', marginLeft: 6 }}>
                        {product.nova_group === 4 ? 'Ultra-processed' :
                            product.nova_group === 3 ? 'Processed' :
                                product.nova_group === 2 ? 'Processed ingredients' :
                                    'Unprocessed'}
                    </span>
                </div>
            )}

            {matches.length > 0 && (
                <div className="product-impacts">
                    {matches.map((m, i) => {
                        const axes = Object.keys(m.impacts);
                        return axes.map((axis, j) => (
                            <span key={`${i}-${j}`} className={`impact-tag ${axis}`}>
                                {axis} {m.impacts[axis]}
                            </span>
                        ));
                    })}
                </div>
            )}

            {expanded && (
                <>
                    {ingredientText && (
                        <div className="product-ingredients">
                            <strong>Ingredients:</strong> {ingredientText}
                        </div>
                    )}

                    {/* Additives for food products */}
                    {product.additives_tags && product.additives_tags.length > 0 && (
                        <div style={{ marginTop: 8 }}>
                            <div className="card-title" style={{ fontSize: 11 }}>Additives ({product.additives_tags.length})</div>
                            <div className="product-impacts">
                                {product.additives_tags.slice(0, 8).map((a, i) => (
                                    <span key={i} className="impact-tag additives">
                                        {a.replace('en:', '')}
                                    </span>
                                ))}
                                {product.additives_tags.length > 8 && (
                                    <span className="impact-tag" style={{ opacity: 0.5 }}>
                                        +{product.additives_tags.length - 8} more
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {matches.length > 0 && (
                        <div style={{ marginTop: 12 }}>
                            <div className="card-title" style={{ fontSize: 11 }}>Flagged Ingredients</div>
                            <ul className="penalty-list">
                                {matches.map((m, i) => (
                                    <li key={i} className="penalty-item" style={{ animationDelay: `${i * 0.05}s` }}>
                                        <span className="penalty-reason" style={{ flex: 2 }}>
                                            <strong>{m.category}</strong>
                                            <br />
                                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.mechanism}</span>
                                        </span>
                                        <span className="penalty-confidence">{m.confidence}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Food-specific impacts (NOVA, additives, nutriments) */}
                    {foodExplanations && foodExplanations.length > 0 && (
                        <div style={{ marginTop: 12 }}>
                            <div className="card-title" style={{ fontSize: 11 }}>Food Analysis</div>
                            <ul className="penalty-list">
                                {foodExplanations.map((e, i) => {
                                    return (
                                        <li key={`food-${i}`} className="penalty-item" style={{ animationDelay: `${i * 0.05}s` }}>
                                            <span className="penalty-reason" style={{ flex: 2 }}>
                                                <strong>{e.reason}</strong>
                                                <div className="product-impacts" style={{ marginTop: 4, marginBottom: 4 }}>
                                                    {Object.entries(e.impacts).map(([axis, delta]) => (
                                                        <span key={axis} className={`impact-tag ${axis}`}>
                                                            {axis} {delta}
                                                        </span>
                                                    ))}
                                                </div>
                                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{e.mechanism}</span>
                                            </span>
                                            <span className="penalty-confidence">{e.confidence}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}

                    {/* Barcode display */}
                    {product.barcode && (
                        <div style={{ marginTop: 8, fontSize: 10, color: 'var(--text-muted)' }}>
                            Barcode: {product.barcode}
                        </div>
                    )}
                </>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                {onAdd && (
                    <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); onAdd(product); }}>
                        + Add to Today
                    </button>
                )}
                {onRemove && (
                    <button className="btn btn-danger btn-sm" onClick={(e) => { e.stopPropagation(); onRemove(); }}>
                        Remove
                    </button>
                )}
            </div>
        </div>
    );
}
