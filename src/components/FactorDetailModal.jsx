import React from 'react';
import { createPortal } from 'react-dom';
import { X, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';

const AXIS_LABELS = {
    metabolic: { label: 'Metabolic', color: 'var(--metabolic-start)' },
    stress: { label: 'Stress', color: 'var(--stress-start)' },
    reproductive: { label: 'Reproductive', color: 'var(--repro-start)' },
    thyroid: { label: 'Thyroid', color: 'var(--thyroid-start, #06b6d4)' },
};

const PLACEHOLDER_ALTERNATIVES = [
    { name: 'Cleaner alternative found', brand: 'Brand A', signal: 'Low Signal' },
    { name: 'Minimal processing option', brand: 'Brand B', signal: 'Low Signal' },
    { name: 'Organic alternative', brand: 'Brand C', signal: 'Low Signal' },
];

export default function FactorDetailModal({ signal, signalType, productCategory, onClose }) {
    if (!signal) return null;

    const isFood = signalType === 'food';
    const title = isFood ? signal.reason : signal.shortReason;
    const description = isFood ? signal.mechanism : signal.detailReason;
    const evidenceLabel = isFood ? 'food data' : (signal.evidenceType || 'unknown');
    const evidenceClass = isFood ? 'food-tag' : (signal.evidenceType || 'proxy');

    // Extract affected axes from impacts
    const impacts = signal.impacts || {};
    const affectedAxes = Object.entries(impacts)
        .filter(([, val]) => val !== 0)
        .map(([axis, delta]) => ({
            axis,
            ...(AXIS_LABELS[axis] || { label: axis, color: '#94a3b8' }),
            severity: Math.abs(delta),
        }));

    return createPortal(
        <div className="factor-modal-overlay" onClick={onClose}>
            <div className="factor-modal" onClick={(e) => e.stopPropagation()}>

                {/* Header */}
                <div className="factor-modal-header">
                    <div>
                        <h3 className="factor-modal-title">{title}</h3>
                        <span className={`evidence-badge ${evidenceClass}`}>{evidenceLabel}</span>
                    </div>
                    <button className="factor-modal-close" onClick={onClose}>
                        <X size={18} />
                    </button>
                </div>

                {/* Mechanism / What This Means */}
                <div className="factor-modal-section">
                    <div className="factor-modal-section-title">What this means</div>
                    <p className="factor-modal-desc">{description}</p>
                </div>

                {/* Affected Hormone Axes */}
                {affectedAxes.length > 0 && (
                    <div className="factor-modal-section">
                        <div className="factor-modal-section-title">Affected hormone axes</div>
                        <div className="axis-pills">
                            {affectedAxes.map(({ axis, label, color, severity }) => (
                                <div key={axis} className="axis-pill" style={{ '--pill-color': color }}>
                                    <span className="axis-pill-label">{label}</span>
                                    <span className="axis-pill-severity">
                                        {'●'.repeat(Math.min(severity, 5))}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Confidence & Exposure Context (chemical signals only) */}
                {!isFood && signal.confidence && (
                    <div className="factor-modal-section">
                        <div className="factor-modal-section-title">Confidence & context</div>
                        <div className="factor-modal-context-grid">
                            <div className="factor-modal-context-item">
                                <span className="context-key">Evidence</span>
                                <span className={`confidence-text conf-${signal.confidence}`}>
                                    {signal.confidence}
                                </span>
                            </div>
                            {signal.exposureNote && (
                                <div className="factor-modal-context-item">
                                    <span className="context-key">Common in</span>
                                    <span className="context-val">{signal.exposureNote}</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Food-specific context */}
                {isFood && (
                    <div className="factor-modal-section">
                        <div className="factor-modal-section-title">Why it matters for hormones</div>
                        <p className="factor-modal-desc">
                            {productCategory === 'food' 
                                ? 'Dietary factors influence hormone levels through digestion, absorption, and metabolic processing. The impacts shown reflect research-based associations between food properties and hormone axis disruption.'
                                : 'This factor relates to dietary properties of the product.'
                            }
                        </p>
                    </div>
                )}

                {/* Divider */}
                <div className="factor-modal-divider" />

                {/* Better Alternatives (placeholder) */}
                <div className="factor-modal-section">
                    <div className="factor-modal-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Sparkles size={14} />
                        Better Alternatives
                    </div>
                    <div className="alt-coming-soon">
                        Personalized alternatives coming soon
                    </div>
                </div>

            </div>
        </div>,
        document.body
    );
}
