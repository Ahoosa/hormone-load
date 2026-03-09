import React from 'react';

export default function ActionList({ actions }) {
    if (!actions || actions.length === 0) return null;

    return (
        <div style={{ marginTop: 4 }}>
            <div className="card-title">Top Actions</div>
            {actions.map((action, i) => (
                <div
                    key={i}
                    className="action-card"
                    style={{ animationDelay: `${i * 0.1}s` }}
                >
                    <div className="action-icon">{action.icon}</div>
                    <div className="action-content">
                        <div className="action-title">{action.title}</div>
                        <div className="action-desc">{action.description}</div>
                    </div>
                </div>
            ))}
        </div>
    );
}
