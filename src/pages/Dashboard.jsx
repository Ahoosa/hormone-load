import React, { useState, useMemo } from 'react';
import { ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AxisScoreCard from '../components/AxisScoreCard';
import PenaltyBreakdown from '../components/PenaltyBreakdown';
import ActionList from '../components/ActionList';
import { getScores, getDailyLog, getProfile, getAllScores, getProductEvents } from '../utils/storage';
import { getToday, getLast7Days, getDayOfWeek } from '../utils/dateUtils';
import { computeBehaviorScores } from '../scoring/behaviorScoring';
import { computeEDCScores } from '../scoring/edcScoring';
import { generateActions } from '../scoring/actionEngine';

function getScoreClass(v) {
    if (v >= 80) return 'good';
    if (v >= 50) return 'ok';
    return 'bad';
}

export default function Dashboard() {
    const navigate = useNavigate();
    const today = getToday();
    const [selectedAxis, setSelectedAxis] = useState(null);

    const todayScores = getScores(today);
    const todayLog = getDailyLog(today);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const profile = useMemo(() => getProfile() || {}, []);

    // Compute scores if not cached
    const scores = useMemo(() => {
        if (todayScores) return todayScores;

        // Live compute
        const { scores: behavScores, explanations: behavExpls } = computeBehaviorScores(todayLog, profile);
        const events = getProductEvents(today);
        const edcResult = computeEDCScores(events, profile);

        const finalScores = {};
        for (const axis of Object.keys(behavScores)) {
            finalScores[axis] = Math.max(0, Math.min(100, behavScores[axis] + (edcResult.impacts[axis] || 0)));
        }

        const allExplanations = [...behavExpls, ...edcResult.explanations];
        const overall = Math.round(Object.values(finalScores).reduce((a, b) => a + b, 0) / 4);

        return {
            axes: finalScores,
            overall,
            explanations: allExplanations,
        };
    }, [todayScores, todayLog, profile, today]);

    const actions = useMemo(() => {
        return generateActions(todayLog, scores.explanations, profile);
    }, [todayLog, scores.explanations, profile]);

    // 7-day trend
    const trendDays = getLast7Days();
    const allScores = getAllScores();
    const trend = trendDays.map(d => ({
        date: d,
        day: getDayOfWeek(d),
        score: allScores[d]?.overall ?? null,
    }));

    const axes = scores.axes || { metabolic: 100, stress: 100, reproductive: 100, thyroid: 100 };
    const overall = scores.overall ?? Math.round(Object.values(axes).reduce((a, b) => a + b, 0) / 4);
    const explanations = scores.explanations || [];

    const hasData = todayLog !== null || (todayScores !== null);

    return (
        <div className="page">
            <div className="page-header">
                <h1 className="page-title">Dashboard</h1>
                <p className="page-subtitle">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </p>
            </div>

            {/* Overall Score */}
            <div className="overall-score">
                <div className={`overall-value ${getScoreClass(overall)}`}>{overall}</div>
                <div className="overall-label">Hormone Load Score</div>
            </div>

            {/* Axis Grid */}
            <div className="axis-grid">
                <AxisScoreCard axis="metabolic" score={axes.metabolic} onClick={() => setSelectedAxis(selectedAxis === 'metabolic' ? null : 'metabolic')} />
                <AxisScoreCard axis="stress" score={axes.stress} onClick={() => setSelectedAxis(selectedAxis === 'stress' ? null : 'stress')} />
                <AxisScoreCard axis="reproductive" score={axes.reproductive} onClick={() => setSelectedAxis(selectedAxis === 'reproductive' ? null : 'reproductive')} />
                <AxisScoreCard axis="thyroid" score={axes.thyroid} onClick={() => setSelectedAxis(selectedAxis === 'thyroid' ? null : 'thyroid')} />
            </div>

            {/* Penalty Breakdown for selected axis */}
            {selectedAxis && explanations.length > 0 && (
                <PenaltyBreakdown explanations={explanations} axis={selectedAxis} />
            )}

            {/* 7-day trend */}
            <div className="card" style={{ marginTop: 16, marginBottom: 16 }}>
                <div className="card-title">7-Day Trend</div>
                <div className="trend-chart">
                    {trend.map((d, i) => (
                        <div
                            key={d.date}
                            className={`trend-bar ${d.score !== null ? getScoreClass(d.score) : 'empty'}`}
                            style={{ height: d.score !== null ? `${Math.max(8, d.score * 0.6)}%` : '8%' }}
                            title={d.score !== null ? `${d.day}: ${d.score}` : `${d.day}: No data`}
                        />
                    ))}
                </div>
                <div className="trend-labels">
                    {trend.map(d => (
                        <span key={d.date} className="trend-label">{d.day}</span>
                    ))}
                </div>
            </div>

            {/* Actions */}
            <ActionList actions={actions} />

            {/* Quick buttons */}
            {!hasData && (
                <div className="card" style={{ textAlign: 'center', marginTop: 16 }}>
                    <div className="empty-state-icon"><ClipboardList size={32} color="var(--text-muted)" /></div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
                        No data logged for today. Start logging to see your scores.
                    </p>
                    <button className="btn btn-primary" onClick={() => navigate('/log')}>
                        Log Today →
                    </button>
                </div>
            )}

            {/* All explanations */}
            {explanations.length > 0 && !selectedAxis && (
                <PenaltyBreakdown explanations={explanations} axis={null} />
            )}

            <div className="disclaimer">
                Scores reflect risk signals & exposure likelihood based on epidemiological evidence.
                They do not measure actual hormone levels. Confidence varies by factor.
            </div>
        </div>
    );
}
