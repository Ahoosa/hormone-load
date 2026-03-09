import React, { useState } from 'react';

export default function PenaltyBreakdown({ explanations, axis }) {
    const [open, setOpen] = useState(false);
    const filtered = axis
        ? explanations.filter(e => e.axis === axis)
        : explanations;

    if (filtered.length === 0) return null;

    const label = axis
        ? `${axis.charAt(0).toUpperCase() + axis.slice(1)} Breakdown`
        : 'Score Breakdown';

    return (
        <div className="card" style={{ marginTop: 8 }}>
            <div className="expandable-header" onClick={() => setOpen(!open)}>
                <span className="card-title" style={{ marginBottom: 0 }}>{label}</span>
                <span className={`expand-arrow ${open ? 'open' : ''}`}>▼</span>
            </div>
            <div className={`expandable-body ${open ? 'open' : ''}`}>
                <ul className="penalty-list" style={{ paddingTop: 8 }}>
                    {filtered.map((exp, i) => (
                        <li
                            key={i}
                            className="penalty-item"
                            style={{ animationDelay: `${i * 0.05}s` }}
                        >
                            <span className={`penalty-delta ${exp.delta < 0 ? 'negative' : 'positive'}`}>
                                {exp.delta > 0 ? '+' : ''}{exp.delta}
                            </span>
                            <span className="penalty-reason">{exp.reason}</span>
                            {exp.confidence && (
                                <span className="penalty-confidence">{exp.confidence}</span>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
