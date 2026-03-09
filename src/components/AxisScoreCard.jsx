import React from 'react';

const CIRCUMFERENCE = 2 * Math.PI * 38; // radius = 38

const gradients = {
    metabolic: { id: 'metabolic-grad', start: '#f59e0b', end: '#d97706' },
    stress: { id: 'stress-grad', start: '#a78bfa', end: '#7c3aed' },
    reproductive: { id: 'repro-grad', start: '#fb7185', end: '#e11d48' },
    thyroid: { id: 'thyroid-grad', start: '#2dd4bf', end: '#0d9488' },
};

function getScoreColor(score) {
    if (score >= 80) return 'var(--score-good)';
    if (score >= 50) return 'var(--score-ok)';
    return 'var(--score-bad)';
}

export default function AxisScoreCard({ axis, score, onClick }) {
    const offset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE;
    const grad = gradients[axis];
    const labels = {
        metabolic: 'Metabolic',
        stress: 'Stress',
        reproductive: 'Reproductive',
        thyroid: 'Thyroid',
    };

    return (
        <div className={`axis-card ${axis}`} onClick={onClick}>
            <div className="axis-score-ring">
                <svg viewBox="0 0 90 90">
                    <defs>
                        <linearGradient id={grad.id} x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor={grad.start} />
                            <stop offset="100%" stopColor={grad.end} />
                        </linearGradient>
                    </defs>
                    <circle className="ring-bg" cx="45" cy="45" r="38" />
                    <circle
                        className={`ring-fill ${axis}`}
                        cx="45" cy="45" r="38"
                        strokeDasharray={CIRCUMFERENCE}
                        strokeDashoffset={offset}
                    />
                </svg>
                <div className="axis-score-value" style={{ color: getScoreColor(score) }}>
                    {score}
                </div>
            </div>
            <div className="axis-name">{labels[axis]}</div>
        </div>
    );
}
