/**
 * EDC Scoring Engine
 * 
 * Matches product ingredients against hazard rules and computes
 * axis-specific impacts with exposure multipliers.
 */

import hazardRules from '../data/hazardRules';
import { computeFoodImpacts } from './foodScoring';

/**
 * Usage frequency multipliers.
 * A moisturizer used daily has fundamentally different cumulative exposure
 * than a body wash used once a week.
 */
export const FREQUENCY_MULTIPLIERS = {
    daily: 1.0,        // baseline — full impact
    weekly: 0.45,      // ~3-4x less cumulative exposure
    occasionally: 0.15, // sporadic use, minimal cumulative
};

export const FREQUENCY_OPTIONS = [
    { value: 'daily', label: 'Daily', emoji: '📅' },
    { value: 'weekly', label: 'Weekly', emoji: '📆' },
    { value: 'occasionally', label: 'Occasionally', emoji: '🔸' },
];

/**
 * Analyze a single product's ingredients and return matched hazards.
 */
export function analyzeProduct(product) {
    const ingredientText = (product.ingredients || '').toLowerCase();
    const matches = [];

    for (const rule of hazardRules) {
        for (const pattern of rule.matchPatterns) {
            if (pattern.test(ingredientText)) {
                matches.push({
                    ruleId: rule.id,
                    category: rule.category,
                    impacts: { ...rule.impacts },
                    confidence: rule.confidence,
                    mechanism: rule.mechanism,
                    exposureNote: rule.exposureNote,
                });
                break; // don't double-match same rule
            }
        }
    }

    return matches;
}

/**
 * Compute EDC scores from a list of product events for the day.
 * Each event = { product, isLeaveOn, ... }
 * 
 * Leave-on products get 1.5x exposure multiplier.
 * Rinse-off products get 0.5x multiplier.
 */
export function computeEDCScores(productEvents, profile = {}) {
    const impacts = { metabolic: 0, stress: 0, reproductive: 0, thyroid: 0 };
    const explanations = [];

    for (const event of productEvents) {
        const product = event.product || event;
        const isLeaveOn = product.isLeaveOn !== undefined ? product.isLeaveOn : event.isLeaveOn;
        const exposureMultiplier = isLeaveOn ? 1.5 : 0.5;

        // Frequency multiplier (default: daily)
        const freq = event.frequency || 'daily';
        const freqMultiplier = FREQUENCY_MULTIPLIERS[freq] ?? 1.0;

        // Vulnerability multiplier
        let vulnMultiplier = 1.0;
        if (profile.pregnant) vulnMultiplier = 1.4;
        else if (profile.thyroidCondition) vulnMultiplier = 1.2;

        const matches = analyzeProduct(product);

        for (const match of matches) {
            for (const [axis, delta] of Object.entries(match.impacts)) {
                if (delta === 0) continue;
                const adjustedDelta = Math.round(delta * exposureMultiplier * freqMultiplier * vulnMultiplier);
                impacts[axis] += adjustedDelta;
                explanations.push({
                    axis,
                    delta: adjustedDelta,
                    reason: `${product.name}: ${match.category}`,
                    confidence: match.confidence,
                    mechanism: match.mechanism,
                    productName: product.name,
                    frequency: freq,
                });
            }
        }
    }

    // Merge food-specific impacts (NOVA, additives, nutriments)
    for (const event of productEvents) {
        const product = event.product || event;
        const freq = event.frequency || 'daily';
        const freqMult = FREQUENCY_MULTIPLIERS[freq] ?? 1.0;

        if (product.nova_group || product.additives_tags || product.nutriments) {
            const foodResult = computeFoodImpacts(product);
            for (const [axis, delta] of Object.entries(foodResult.impacts)) {
                impacts[axis] += Math.round(delta * freqMult);
            }
            // Tag food explanations with frequency-adjusted deltas
            for (const expl of foodResult.explanations) {
                const adjusted = {};
                for (const [a, d] of Object.entries(expl.impacts)) {
                    adjusted[a] = Math.round(d * freqMult);
                }
                explanations.push({ ...expl, impacts: adjusted, frequency: freq });
            }
        }
    }

    return { impacts, explanations };
}

/**
 * Get a summary score for a product (0-100, 100 = clean).
 */
export function getProductScore(product, frequency = 'daily') {
    const matches = analyzeProduct(product);
    const freqMult = FREQUENCY_MULTIPLIERS[frequency] ?? 1.0;

    // EDC ingredient-based impact
    let totalImpact = 0;
    for (const match of matches) {
        for (const delta of Object.values(match.impacts)) {
            totalImpact += Math.abs(delta);
        }
    }

    const isLeaveOn = product.isLeaveOn;
    const exposureMult = isLeaveOn ? 1.5 : 0.5;
    const adjustedImpact = totalImpact * exposureMult * freqMult;

    // Food-specific impact (NOVA, additives, nutriments)
    let foodPenalty = 0;
    let foodExplanations = [];
    if (product.nova_group || product.additives_tags || product.nutriments) {
        const foodResult = computeFoodImpacts(product);
        for (const delta of Object.values(foodResult.impacts)) {
            foodPenalty += Math.abs(delta);
        }
        foodExplanations = foodResult.explanations;
    }

    // Combined score: EDC (×5 weight) + Food (×3 weight, lower since food is daily exposure)
    const combinedPenalty = adjustedImpact * 5 + foodPenalty * freqMult * 3;
    let score = Math.max(0, Math.min(100, 100 - combinedPenalty));

    // Baseline: products with no matches AND no food data get 95
    if (matches.length === 0 && foodPenalty === 0) score = 95;

    let label = 'Clean';
    if (score < 30) label = 'High Concern';
    else if (score < 60) label = 'Moderate Concern';
    else if (score < 80) label = 'Low Concern';
    else label = 'Minimal Concern';

    return { score: Math.round(score), label, matches, foodExplanations, frequency };
}
