import React, { useMemo } from 'react';
import { Shield, ShieldAlert, ShieldCheck, HelpCircle, ArrowRight, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getDailyLog, getProfile, getProductEvents } from '../utils/storage';
import { getToday } from '../utils/dateUtils';
import { computeDailyOverview } from '../scoring/edcScoring';

export default function Dashboard() {
    const navigate = useNavigate();
    const today = getToday();

    const todayLog = getDailyLog(today);
    const profile = useMemo(() => getProfile() || {}, []);
    const events = useMemo(() => getProductEvents(today), [today]);

    const overview = useMemo(() => computeDailyOverview(events, profile), [events, profile]);
    const { overallLevel, mainDrivers, mostAffectedAxis, impacts, confidenceSummary } = overview;

    // Badge styling
    let badgeClass = 'signal-unclear';
    let BadgeIcon = HelpCircle;
    if (overallLevel === 'Low Signal') {
        badgeClass = 'signal-low';
        BadgeIcon = ShieldCheck;
    } else if (overallLevel === 'Moderate Signal') {
        badgeClass = 'signal-moderate';
        BadgeIcon = Shield;
    } else if (overallLevel === 'Elevated Signal') {
        badgeClass = 'signal-elevated';
        BadgeIcon = ShieldAlert;
    }

    const hasData = events.length > 0;

    // Normalize impacts for the horizontal bar width (arbitrary max for visual scale, e.g. 15 points = 100%)
    const maxBarValue = 15;
    const getBarWidth = (val) => `${Math.min(100, (val / maxBarValue) * 100)}%`;

    return (
        <div className="page" style={{ paddingBottom: 100 }}>
            <div className="page-header">
                <h1 className="page-title">Overview</h1>
                <p className="page-subtitle">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                </p>
            </div>

            {!hasData ? (
                <div className="card" style={{ textAlign: 'center', marginTop: 16 }}>
                    <div className="empty-state-icon"><HelpCircle size={32} color="var(--text-muted)" /></div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 16 }}>
                        No products or exposures logged today.
                    </p>
                    <button className="btn-action primary" onClick={() => navigate('/')}>
                        Check a product
                    </button>
                </div>
            ) : (
                <div className="fade-in">

                    {/* Today's Overview */}
                    <div className="overview-hero">
                        <div className="overview-title">Today's Exposure</div>
                        <div className={`signal-badge ${badgeClass} large-badge`}>
                            <BadgeIcon size={18} />
                            <span>{overallLevel}</span>
                        </div>
                        <p className="overview-summary">
                            {overallLevel === 'Low Signal' && "Today's tracked exposures look relatively light."}
                            {overallLevel === 'Moderate Signal' && "A few moderate signals detected in today's routine."}
                            {overallLevel === 'Elevated Signal' && "Today's signals are elevated, mainly driven by personal care items or ultra-processed foods."}
                            {overallLevel === 'Unclear' && "Not enough data to assess today's overall exposure."}
                        </p>
                        <div className={`confidence-text conf-${confidenceSummary}`} style={{ fontSize: 12, marginTop: 12 }}>
                            Confidence: {confidenceSummary} (based on data completeness)
                        </div>
                    </div>

                    {/* Top Drivers */}
                    {mainDrivers.length > 0 && (
                        <div className="overview-section">
                            <h2 className="overview-section-title">Top Drivers Today</h2>
                            <ul className="driver-list">
                                {mainDrivers.map((driver, i) => (
                                    <li key={i} className="driver-item">
                                        <ArrowRight size={14} className="driver-icon" />
                                        <span>{driver}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Axis Breakdown */}
                    {overallLevel !== 'Unclear' && (
                        <div className="overview-section">
                            <h2 className="overview-section-title">Signal Breakdown</h2>
                            <div className="axis-bars">
                                {['metabolic', 'stress', 'reproductive', 'thyroid'].map(axis => (
                                    <div key={axis} className="axis-bar-row">
                                        <div className="axis-bar-label">{axis.charAt(0).toUpperCase() + axis.slice(1)}</div>
                                        <div className="axis-bar-track">
                                            <div
                                                className={`axis-bar-fill ${axis}`}
                                                style={{ width: getBarWidth(impacts[axis] || 0) }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Patterns */}
                    <div className="overview-section">
                        <h2 className="overview-section-title">Observable Patterns</h2>
                        <div className="pattern-card">
                            <TrendingUp size={16} className="pattern-icon" />
                            <p className="pattern-text">
                                {mostAffectedAxis
                                    ? `Most accumulated signals today are interacting with the ${mostAffectedAxis} axis.`
                                    : 'No dominant axis patterns detected today.'}
                            </p>
                        </div>
                    </div>

                    {/* Safer Swaps */}
                    <div className="overview-section">
                        <h2 className="overview-section-title">Safer Swap Opportunities</h2>
                        <div className="swap-card">
                            {mainDrivers.length > 0 ? (
                                <p className="swap-text">Consider checking out alternatives for: <strong>{mainDrivers[0].split('(')[0].trim()}</strong>.</p>
                            ) : (
                                <p className="swap-text">No immediate swaps suggested.</p>
                            )}
                            <button className="btn-action secondary" onClick={() => navigate('/')} style={{ marginTop: 12 }}>
                                Search alternatives
                            </button>
                        </div>
                    </div>

                </div>
            )}

            <div className="detail-disclaimer" style={{ marginTop: 40 }}>
                Signals reflect exposure likelihood based on ingredient proxies. They do not measure actual hormone levels. Not a medical diagnosis.
            </div>
        </div>
    );
}
