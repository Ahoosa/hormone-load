/**
 * Behavior Scoring Engine
 * 
 * Each axis starts at 100. Penalties subtract, credits add.
 * Scores are clamped to 0-100.
 * 
 * Based on ranked evidence from the research document:
 * Sleep > Weight > Activity > Diet > Alcohol > Caffeine
 */

export function computeBehaviorScores(log, profile = {}) {
    const scores = {
        metabolic: 100,
        stress: 100,
        reproductive: 100,
        thyroid: 100,
    };
    const explanations = [];

    if (!log) return { scores, explanations };

    // --- Sleep ---
    const sleep = parseFloat(log.sleepHours) || 0;
    if (sleep > 0 && sleep < 6) {
        scores.stress -= 25;
        scores.metabolic -= 15;
        scores.reproductive -= 8;
        explanations.push(
            { axis: 'stress', delta: -25, reason: `Sleep ${sleep}h (<6h)`, confidence: 'high' },
            { axis: 'metabolic', delta: -15, reason: `Sleep ${sleep}h (<6h)`, confidence: 'high' },
            { axis: 'reproductive', delta: -8, reason: `Sleep ${sleep}h (<6h)`, confidence: 'high' },
        );
    } else if (sleep >= 6 && sleep < 7) {
        scores.stress -= 12;
        scores.metabolic -= 8;
        explanations.push(
            { axis: 'stress', delta: -12, reason: `Sleep ${sleep}h (6-7h)`, confidence: 'high' },
            { axis: 'metabolic', delta: -8, reason: `Sleep ${sleep}h (6-7h)`, confidence: 'high' },
        );
    }
    // 7-9h = ideal, no penalty

    // --- Caffeine timing ---
    const caffeine = log.caffeineTiming || 'none';
    if (caffeine === 'afternoon') {
        scores.stress -= 6;
        explanations.push({ axis: 'stress', delta: -6, reason: 'Caffeine after noon', confidence: 'moderate' });
    } else if (caffeine === 'evening') {
        scores.stress -= 12;
        scores.metabolic -= 4;
        explanations.push(
            { axis: 'stress', delta: -12, reason: 'Caffeine in evening (disrupts sleep)', confidence: 'moderate' },
            { axis: 'metabolic', delta: -4, reason: 'Caffeine in evening (sleep→insulin)', confidence: 'moderate' },
        );
    }

    // --- Exercise ---
    const exerciseMin = parseInt(log.exerciseMinutes) || 0;
    const exerciseType = log.exerciseType || 'none';
    const lowEnergyFlag = log.lowEnergyAvailability || false;

    if (exerciseMin >= 20 && exerciseMin <= 90 && exerciseType !== 'none') {
        scores.metabolic += 8;
        scores.stress += 4;
        explanations.push(
            { axis: 'metabolic', delta: +8, reason: `${exerciseType} ${exerciseMin} min`, confidence: 'high' },
            { axis: 'stress', delta: +4, reason: `${exerciseType} ${exerciseMin} min`, confidence: 'high' },
        );
    }

    if (exerciseMin > 60 && lowEnergyFlag) {
        scores.reproductive -= 10;
        explanations.push(
            { axis: 'reproductive', delta: -10, reason: 'High training volume + low fuel (RED-S risk)', confidence: 'moderate' },
        );
    }

    // --- Ultra-processed food (UPF) ---
    const upf = parseInt(log.upfServings) || 0;
    if (upf > 0) {
        const penalty = Math.min(upf * 4, 24);
        scores.metabolic -= penalty;
        explanations.push(
            { axis: 'metabolic', delta: -penalty, reason: `${upf} ultra-processed serving${upf > 1 ? 's' : ''}`, confidence: 'high' },
        );
    }

    // --- Fiber ---
    const fiber = parseInt(log.fiberServings) || 0;
    if (fiber > 0) {
        const credit = Math.min(fiber * 3, 18);
        scores.metabolic += credit;
        explanations.push(
            { axis: 'metabolic', delta: +credit, reason: `${fiber} fiber serving${fiber > 1 ? 's' : ''}`, confidence: 'high' },
        );
        if (fiber >= 3) {
            scores.reproductive += 2;
            explanations.push(
                { axis: 'reproductive', delta: +2, reason: 'Fiber ≥3 (estrogen excretion support)', confidence: 'moderate' },
            );
        }
    }

    // --- Alcohol ---
    const drinks = parseInt(log.alcoholDrinks) || 0;
    if (drinks > 0) {
        const stressPenalty = Math.min(drinks * 4, 20);
        const reproPenalty = Math.min(drinks * 3, 15);
        const metPenalty = Math.min(drinks * 2, 10);
        scores.stress -= stressPenalty;
        scores.reproductive -= reproPenalty;
        scores.metabolic -= metPenalty;
        explanations.push(
            { axis: 'stress', delta: -stressPenalty, reason: `${drinks} alcoholic drink${drinks > 1 ? 's' : ''}`, confidence: 'high' },
            { axis: 'reproductive', delta: -reproPenalty, reason: `${drinks} alcoholic drink${drinks > 1 ? 's' : ''}`, confidence: 'high' },
            { axis: 'metabolic', delta: -metPenalty, reason: `${drinks} alcoholic drink${drinks > 1 ? 's' : ''}`, confidence: 'moderate' },
        );
    }

    // --- Vulnerability modifiers ---
    if (profile.pregnant) {
        // Pregnant: amplify EDC/reproductive sensitivity
        if (scores.reproductive < 100) {
            const extraPenalty = Math.round((100 - scores.reproductive) * 0.2);
            scores.reproductive -= extraPenalty;
            if (extraPenalty > 0) {
                explanations.push(
                    { axis: 'reproductive', delta: -extraPenalty, reason: 'Pregnancy sensitivity multiplier', confidence: 'moderate' },
                );
            }
        }
    }

    // Clamp all axes
    scores.metabolic = clamp(scores.metabolic, 0, 100);
    scores.stress = clamp(scores.stress, 0, 100);
    scores.reproductive = clamp(scores.reproductive, 0, 100);
    scores.thyroid = clamp(scores.thyroid, 0, 100);

    return { scores, explanations };
}

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}
