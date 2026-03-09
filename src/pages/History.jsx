import React, { useState, useMemo } from 'react';
import { ClipboardList } from 'lucide-react';
import AxisScoreCard from '../components/AxisScoreCard';
import PenaltyBreakdown from '../components/PenaltyBreakdown';
import { getAllScores } from '../utils/storage';
import { getToday, getDaysInMonth, getMonthName, formatDate } from '../utils/dateUtils';

function getScoreClass(v) {
    if (v >= 80) return 'good';
    if (v >= 50) return 'ok';
    return 'bad';
}

export default function History() {
    const todayDate = new Date();
    const [viewYear, setViewYear] = useState(todayDate.getFullYear());
    const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
    const [selectedDate, setSelectedDate] = useState(null);

    const allScores = getAllScores();
    const today = getToday();

    const prevMonth = () => {
        if (viewMonth === 0) {
            setViewMonth(11);
            setViewYear(y => y - 1);
        } else {
            setViewMonth(m => m - 1);
        }
    };

    const nextMonth = () => {
        if (viewMonth === 11) {
            setViewMonth(0);
            setViewYear(y => y + 1);
        } else {
            setViewMonth(m => m + 1);
        }
    };

    // Build calendar grid
    const calendarDays = useMemo(() => {
        const daysInMonth = getDaysInMonth(viewYear, viewMonth);
        const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

        const days = [];
        // Empty cells for days before month starts
        for (let i = 0; i < firstDayOfWeek; i++) {
            days.push({ day: null, date: null });
        }
        // Month days
        for (let d = 1; d <= daysInMonth; d++) {
            const date = formatDate(new Date(viewYear, viewMonth, d));
            const scoreData = allScores[date];
            days.push({
                day: d,
                date,
                score: scoreData?.overall ?? null,
                isToday: date === today,
            });
        }
        return days;
    }, [viewYear, viewMonth, allScores, today]);

    const selectedScores = selectedDate ? allScores[selectedDate] : null;

    return (
        <div className="page">
            <div className="page-header">
                <h1 className="page-title">History</h1>
                <p className="page-subtitle">Your hormone load over time</p>
            </div>

            {/* Calendar nav */}
            <div className="calendar-nav">
                <button className="calendar-arrow" onClick={prevMonth}>←</button>
                <span className="calendar-month">{getMonthName(viewMonth)} {viewYear}</span>
                <button className="calendar-arrow" onClick={nextMonth}>→</button>
            </div>

            {/* Calendar grid */}
            <div className="calendar-grid">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <div key={i} className="calendar-header">{d}</div>
                ))}
                {calendarDays.map((cell, i) => (
                    <div
                        key={i}
                        className={[
                            'calendar-cell',
                            cell.day === null ? 'empty' : '',
                            cell.isToday ? 'today' : '',
                            cell.score !== null ? 'has-score' : '',
                            cell.score !== null ? `score-${getScoreClass(cell.score)}` : '',
                            selectedDate === cell.date ? 'selected' : '',
                        ].join(' ')}
                        onClick={() => cell.date && setSelectedDate(cell.date === selectedDate ? null : cell.date)}
                        style={selectedDate === cell.date ? {
                            background: 'rgba(99, 102, 241, 0.15)',
                            border: '1px solid rgba(99, 102, 241, 0.4)',
                        } : {}}
                    >
                        {cell.day}
                    </div>
                ))}
            </div>

            {/* Selected day details */}
            {selectedDate && selectedScores && (
                <div className="fade-in">
                    <div className="card" style={{ marginBottom: 12 }}>
                        <div className="card-title">{new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
                        <div style={{ textAlign: 'center', marginBottom: 12 }}>
                            <span
                                style={{
                                    fontSize: 36,
                                    fontWeight: 800,
                                    color: selectedScores.overall >= 80 ? 'var(--score-good)' :
                                        selectedScores.overall >= 50 ? 'var(--score-ok)' : 'var(--score-bad)',
                                }}
                            >
                                {selectedScores.overall}
                            </span>
                            <span style={{ fontSize: 13, color: 'var(--text-muted)', marginLeft: 4 }}>overall</span>
                        </div>
                    </div>

                    {selectedScores.axes && (
                        <div className="axis-grid">
                            <AxisScoreCard axis="metabolic" score={selectedScores.axes.metabolic} />
                            <AxisScoreCard axis="stress" score={selectedScores.axes.stress} />
                            <AxisScoreCard axis="reproductive" score={selectedScores.axes.reproductive} />
                            <AxisScoreCard axis="thyroid" score={selectedScores.axes.thyroid} />
                        </div>
                    )}

                    {selectedScores.explanations && selectedScores.explanations.length > 0 && (
                        <PenaltyBreakdown explanations={selectedScores.explanations} />
                    )}
                </div>
            )}

            {selectedDate && !selectedScores && (
                <div className="card" style={{ textAlign: 'center' }}>
                    <div className="empty-state-icon"><ClipboardList size={32} color="var(--text-muted)" /></div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                        No data logged for this day.
                    </p>
                </div>
            )}

            {/* Stats */}
            {Object.keys(allScores).length > 0 && (
                <div className="card" style={{ marginTop: 20 }}>
                    <div className="card-title">Stats</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, textAlign: 'center' }}>
                        <div>
                            <div style={{ fontSize: 24, fontWeight: 800 }}>{Object.keys(allScores).length}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Days logged</div>
                        </div>
                        <div>
                            <div style={{ fontSize: 24, fontWeight: 800 }}>
                                {Math.round(Object.values(allScores).reduce((a, s) => a + (s.overall || 0), 0) / Object.keys(allScores).length)}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Avg score</div>
                        </div>
                        <div>
                            <div style={{ fontSize: 24, fontWeight: 800 }}>
                                {Math.max(...Object.values(allScores).map(s => s.overall || 0))}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Best day</div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
