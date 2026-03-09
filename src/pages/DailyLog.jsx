import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, Dumbbell, Wine, Coffee, Beef, Salad, AlertTriangle } from 'lucide-react';
import { getDailyLog, saveDailyLog, getProfile, getProductEvents, saveScores } from '../utils/storage';
import { getToday } from '../utils/dateUtils';
import { computeBehaviorScores } from '../scoring/behaviorScoring';
import { computeEDCScores } from '../scoring/edcScoring';

function getScoreClass(v) {
    if (v >= 80) return 'good';
    if (v >= 50) return 'ok';
    return 'bad';
}

export default function DailyLog() {
    const navigate = useNavigate();
    const today = getToday();
    const profile = useMemo(() => getProfile() || {}, []);

    const [log, setLog] = useState({
        sleepHours: 7,
        exerciseType: 'none',
        exerciseMinutes: 0,
        lowEnergyAvailability: false,
        alcoholDrinks: 0,
        caffeineTiming: 'none',
        upfServings: 0,
        fiberServings: 0,
    });

    useEffect(() => {
        const existing = getDailyLog(today);
        if (existing) setLog(existing);
    }, [today]);

    const updateLog = (field, value) => {
        setLog(prev => ({ ...prev, [field]: value }));
    };

    // Live score preview
    const preview = useMemo(() => {
        const { scores } = computeBehaviorScores(log, profile);
        const events = getProductEvents(today);
        if (events.length > 0) {
            const { impacts } = computeEDCScores(events, profile);
            for (const axis of Object.keys(scores)) {
                scores[axis] = Math.max(0, Math.min(100, scores[axis] + (impacts[axis] || 0)));
            }
        }
        return scores;
    }, [log, today, profile]);

    const handleSave = () => {
        saveDailyLog(today, log);

        // Compute and save full scores
        const { scores, explanations } = computeBehaviorScores(log, profile);
        const events = getProductEvents(today);
        const edcResult = computeEDCScores(events, profile);

        const finalScores = {};
        for (const axis of Object.keys(scores)) {
            finalScores[axis] = Math.max(0, Math.min(100, scores[axis] + (edcResult.impacts[axis] || 0)));
        }

        const allExplanations = [...explanations, ...edcResult.explanations];
        const overall = Math.round(
            (finalScores.metabolic + finalScores.stress + finalScores.reproductive + finalScores.thyroid) / 4
        );

        saveScores(today, {
            axes: finalScores,
            overall,
            explanations: allExplanations,
            timestamp: new Date().toISOString(),
        });

        navigate('/');
    };

    return (
        <div className="page">
            <div className="page-header">
                <h1 className="page-title">Daily Log</h1>
                <p className="page-subtitle">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>

            {/* Live score preview */}
            <div className="score-preview">
                {[
                    { key: 'metabolic', label: 'MET', color: 'var(--metabolic-start)' },
                    { key: 'stress', label: 'STR', color: 'var(--stress-start)' },
                    { key: 'reproductive', label: 'REP', color: 'var(--repro-start)' },
                    { key: 'thyroid', label: 'THY', color: 'var(--thyroid-start)' },
                ].map(({ key, label, color }) => (
                    <div className="score-preview-item" key={key}>
                        <div className={`score-preview-value ${getScoreClass(preview[key])}`} style={{ color }}>
                            {preview[key]}
                        </div>
                        <div className="score-preview-label">{label}</div>
                    </div>
                ))}
            </div>

            {/* Sleep */}
            <div className="quick-input">
                <div className="quick-input-left">
                    <div className="quick-input-icon"><Moon size={24} /></div>
                    <div>
                        <div className="quick-input-label">Sleep</div>
                        <div className="quick-input-sub">Hours last night</div>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 20, fontWeight: 800, minWidth: 40, textAlign: 'center' }}>
                        {log.sleepHours}h
                    </span>
                </div>
            </div>
            <div style={{ padding: '0 16px 20px' }}>
                <input
                    type="range"
                    min="0"
                    max="12"
                    step="0.5"
                    value={log.sleepHours}
                    onChange={(e) => updateLog('sleepHours', parseFloat(e.target.value))}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                    <span>0h</span>
                    <span style={{ color: log.sleepHours >= 7 && log.sleepHours <= 9 ? 'var(--score-good)' : 'var(--text-muted)' }}>
                        7-9h ideal
                    </span>
                    <span>12h</span>
                </div>
            </div>

            {/* Exercise */}
            <div className="quick-input">
                <div className="quick-input-left">
                    <div className="quick-input-icon"><Dumbbell size={24} /></div>
                    <div>
                        <div className="quick-input-label">Exercise</div>
                        <div className="quick-input-sub">{log.exerciseType === 'none' ? 'None today' : `${log.exerciseMinutes} min ${log.exerciseType}`}</div>
                    </div>
                </div>
            </div>
            <div style={{ padding: '0 16px 8px' }}>
                <div className="chip-group" style={{ marginBottom: 12 }}>
                    {['none', 'resistance', 'cardio', 'HIIT', 'yoga', 'walking'].map(t => (
                        <div
                            key={t}
                            className={`chip ${log.exerciseType === t ? 'active' : ''}`}
                            onClick={() => updateLog('exerciseType', t)}
                        >
                            {t === 'none' ? 'None' : t.charAt(0).toUpperCase() + t.slice(1)}
                        </div>
                    ))}
                </div>
                {log.exerciseType !== 'none' && (
                    <div style={{ marginBottom: 8 }}>
                        <input
                            type="range"
                            min="0"
                            max="120"
                            step="5"
                            value={log.exerciseMinutes}
                            onChange={(e) => updateLog('exerciseMinutes', parseInt(e.target.value))}
                        />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>
                            <span>0 min</span>
                            <span>{log.exerciseMinutes} min</span>
                            <span>120 min</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Alcohol */}
            <div className="quick-input">
                <div className="quick-input-left">
                    <div className="quick-input-icon"><Wine size={24} /></div>
                    <div>
                        <div className="quick-input-label">Alcohol</div>
                        <div className="quick-input-sub">Drinks today</div>
                    </div>
                </div>
                <div className="counter">
                    <button
                        className="counter-btn"
                        onClick={() => updateLog('alcoholDrinks', Math.max(0, log.alcoholDrinks - 1))}
                    >−</button>
                    <span className="counter-value">{log.alcoholDrinks}</span>
                    <button
                        className="counter-btn"
                        onClick={() => updateLog('alcoholDrinks', Math.min(10, log.alcoholDrinks + 1))}
                    >+</button>
                </div>
            </div>

            {/* Caffeine */}
            <div className="quick-input">
                <div className="quick-input-left">
                    <div className="quick-input-icon"><Coffee size={24} /></div>
                    <div>
                        <div className="quick-input-label">Caffeine</div>
                        <div className="quick-input-sub">Latest intake</div>
                    </div>
                </div>
            </div>
            <div style={{ padding: '0 16px 20px' }}>
                <div className="chip-group">
                    {[
                        { value: 'none', label: 'None' },
                        { value: 'morning', label: 'Morning' },
                        { value: 'afternoon', label: 'Afternoon' },
                        { value: 'evening', label: 'Evening' },
                    ].map(({ value, label }) => (
                        <div
                            key={value}
                            className={`chip ${log.caffeineTiming === value ? 'active' : ''}`}
                            onClick={() => updateLog('caffeineTiming', value)}
                        >
                            {label}
                        </div>
                    ))}
                </div>
            </div>

            {/* UPF */}
            <div className="quick-input">
                <div className="quick-input-left">
                    <div className="quick-input-icon"><Beef size={24} /></div>
                    <div>
                        <div className="quick-input-label">Ultra-Processed</div>
                        <div className="quick-input-sub">Servings today</div>
                    </div>
                </div>
                <div className="counter">
                    <button
                        className="counter-btn"
                        onClick={() => updateLog('upfServings', Math.max(0, log.upfServings - 1))}
                    >−</button>
                    <span className="counter-value">{log.upfServings}</span>
                    <button
                        className="counter-btn"
                        onClick={() => updateLog('upfServings', Math.min(10, log.upfServings + 1))}
                    >+</button>
                </div>
            </div>

            {/* Fiber */}
            <div className="quick-input">
                <div className="quick-input-left">
                    <div className="quick-input-icon"><Salad size={24} /></div>
                    <div>
                        <div className="quick-input-label">Fiber</div>
                        <div className="quick-input-sub">Servings today</div>
                    </div>
                </div>
                <div className="counter">
                    <button
                        className="counter-btn"
                        onClick={() => updateLog('fiberServings', Math.max(0, log.fiberServings - 1))}
                    >−</button>
                    <span className="counter-value">{log.fiberServings}</span>
                    <button
                        className="counter-btn"
                        onClick={() => updateLog('fiberServings', Math.min(10, log.fiberServings + 1))}
                    >+</button>
                </div>
            </div>

            <div style={{ padding: '24px 0' }}>
                <button className="btn btn-primary btn-block" onClick={handleSave}>
                    Save & View Scores →
                </button>
            </div>

            <div className="disclaimer">
                <AlertTriangle size={14} style={{ marginRight: 4, verticalAlign: -2 }} /> This app scores risk signals & exposure likelihood — it does not measure your actual hormone levels.
                Evidence quality varies by factor. See breakdowns for confidence levels.
            </div>
        </div>
    );
}
