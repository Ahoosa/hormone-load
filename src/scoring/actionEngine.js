/**
 * Action Suggestion Engine
 * 
 * Generates ranked, evidence-based suggestions based on today's biggest penalties.
 * Inspired by the research ranking: sleep > weight > activity > diet > alcohol > EDC.
 */

export function generateActions(log, explanations, profile = {}) {
    if (!log && (!explanations || explanations.length === 0)) {
        return [
            {
                priority: 1,
                icon: '📝',
                title: 'Start logging today',
                description: 'Log your sleep, exercise, diet, and product use to get personalized insights.',
                axis: 'all',
            },
        ];
    }

    const actions = [];
    const sleep = parseFloat(log?.sleepHours) || 0;
    const alcohol = parseInt(log?.alcoholDrinks) || 0;
    const upf = parseInt(log?.upfServings) || 0;
    const fiber = parseInt(log?.fiberServings) || 0;
    const caffeine = log?.caffeineTiming || 'none';
    const exercise = parseInt(log?.exerciseMinutes) || 0;

    // Sleep is always #1 lever
    if (sleep > 0 && sleep < 6) {
        actions.push({
            priority: 1,
            icon: '🌙',
            title: 'Sleep is your #1 lever tonight',
            description: `You logged ${sleep}h — even 30 more minutes can improve cortisol rhythm, insulin sensitivity, and appetite hormones.`,
            axis: 'stress',
            impact: 'high',
        });
    } else if (sleep >= 6 && sleep < 7) {
        actions.push({
            priority: 2,
            icon: '🌙',
            title: 'Push for 7+ hours tonight',
            description: 'Getting to 7h eliminates your stress and metabolic sleep penalties entirely.',
            axis: 'stress',
            impact: 'moderate',
        });
    }

    // Alcohol
    if (alcohol >= 3) {
        actions.push({
            priority: 2,
            icon: '🍷',
            title: 'Alcohol is hitting hard today',
            description: `${alcohol} drinks significantly affects your stress hormones and reproductive axis. Consider reducing to 1-2.`,
            axis: 'reproductive',
            impact: 'high',
        });
    } else if (alcohol > 0) {
        actions.push({
            priority: 4,
            icon: '🍷',
            title: 'Alcohol is affecting your hormones',
            description: `${alcohol} drink${alcohol > 1 ? 's' : ''} creates penalties across stress, reproductive, and metabolic axes.`,
            axis: 'stress',
            impact: 'moderate',
        });
    }

    // UPF
    if (upf >= 4) {
        actions.push({
            priority: 3,
            icon: '🍔',
            title: 'High ultra-processed food load',
            description: `${upf} UPF servings is driving metabolic insulin penalties. Swapping 1-2 for whole foods makes a difference.`,
            axis: 'metabolic',
            impact: 'high',
        });
    } else if (upf >= 2) {
        actions.push({
            priority: 5,
            icon: '🍔',
            title: 'Swap 1 UPF serving for whole food',
            description: 'Each ultra-processed serving costs −4 on your metabolic axis. Fiber-rich alternatives get you +3.',
            axis: 'metabolic',
            impact: 'moderate',
        });
    }

    // Fiber
    if (fiber < 2) {
        actions.push({
            priority: 4,
            icon: '🥦',
            title: 'Add more fiber today',
            description: 'Fiber improves insulin response and supports estrogen excretion. Aim for 3+ servings.',
            axis: 'metabolic',
            impact: 'moderate',
        });
    }

    // Caffeine timing
    if (caffeine === 'evening') {
        actions.push({
            priority: 3,
            icon: '☕',
            title: 'Shift caffeine earlier tomorrow',
            description: 'Evening caffeine disrupts sleep and cascades into cortisol and insulin penalties. Try cutting off before noon.',
            axis: 'stress',
            impact: 'moderate',
        });
    } else if (caffeine === 'afternoon') {
        actions.push({
            priority: 5,
            icon: '☕',
            title: 'Consider morning-only caffeine',
            description: 'Afternoon caffeine mildly affects your cortisol rhythm. Morning-only is the cleanest pattern.',
            axis: 'stress',
            impact: 'low',
        });
    }

    // Exercise
    if (exercise === 0) {
        actions.push({
            priority: 3,
            icon: '🏃',
            title: 'Move your body',
            description: '20+ minutes of exercise adds +8 metabolic and +4 stress credits. Even a walk helps.',
            axis: 'metabolic',
            impact: 'moderate',
        });
    }

    // EDC exposure — check if many product explanations
    const edcExplanations = (explanations || []).filter(e => e.productName);
    if (edcExplanations.length >= 3) {
        actions.push({
            priority: 4,
            icon: '🧴',
            title: 'Multiple product exposures today',
            description: `${edcExplanations.length} flagged ingredients across your products. Consider fragrance-free alternatives for leave-on products.`,
            axis: 'reproductive',
            impact: 'moderate',
        });
    }

    // Sort by priority
    actions.sort((a, b) => a.priority - b.priority);

    // Return top 3
    return actions.slice(0, 3);
}
