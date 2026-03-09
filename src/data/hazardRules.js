/**
 * Hazard Rules Knowledge Base
 * 
 * ~30 rules mapping ingredient keywords to hormone-axis impacts.
 * Based on the research document's EDC section.
 * 
 * Each rule has:
 * - matchPatterns: regex patterns to match against ingredient text
 * - category: chemical class
 * - bucket: which hormone axis is primarily affected
 * - impacts: { axis: delta } pairs  
 * - confidence: 'high' | 'moderate' | 'low'
 * - mechanism: brief explanation
 */

const hazardRules = [
    // --- Phthalates ---
    {
        id: 'phthalate-fragrance',
        matchPatterns: [/fragrance/i, /parfum/i, /perfume/i],
        category: 'Phthalates (fragrance proxy)',
        impacts: { reproductive: -4 },
        confidence: 'moderate',
        mechanism: 'Anti-androgenic activity; altered steroidogenesis via PPAR pathways',
        exposureNote: 'Common in personal care, cleaning products',
    },
    {
        id: 'phthalate-dehp',
        matchPatterns: [/DEHP/i, /di\s*\(2-ethylhexyl\)\s*phthalate/i, /diethylhexyl phthalate/i],
        category: 'Phthalates (DEHP)',
        impacts: { reproductive: -5, thyroid: -2 },
        confidence: 'moderate',
        mechanism: 'Anti-androgenic; semen quality effects; thyroid marker associations',
        exposureNote: 'Food contact, PVC products, medical devices',
    },
    {
        id: 'phthalate-dbp',
        matchPatterns: [/DBP/i, /dibutyl phthalate/i],
        category: 'Phthalates (DBP)',
        impacts: { reproductive: -4 },
        confidence: 'moderate',
        mechanism: 'Anti-androgenic activity',
        exposureNote: 'Nail polish, adhesives, some personal care',
    },
    {
        id: 'phthalate-dep',
        matchPatterns: [/DEP/i, /diethyl phthalate/i],
        category: 'Phthalates (DEP)',
        impacts: { reproductive: -3 },
        confidence: 'low',
        mechanism: 'Weaker anti-androgenic signals than DEHP/DBP',
        exposureNote: 'Fragrance carrier in cosmetics',
    },

    // --- Bisphenols ---
    {
        id: 'bpa',
        matchPatterns: [/\bBPA\b/i, /bisphenol\s*A/i],
        category: 'Bisphenols (BPA)',
        impacts: { reproductive: -3, thyroid: -3 },
        confidence: 'moderate',
        mechanism: 'ER agonism; receptor cross-talk; thyroid transport/receptor effects',
        exposureNote: 'Food-contact plastics, can liners, thermal paper',
    },
    {
        id: 'bps-bpf',
        matchPatterns: [/\bBPS\b/i, /\bBPF\b/i, /bisphenol\s*S/i, /bisphenol\s*F/i],
        category: 'Bisphenols (BPS/BPF)',
        impacts: { reproductive: -2, thyroid: -2 },
        confidence: 'low',
        mechanism: 'Similar ER activity as BPA; marketed as "BPA-free" alternatives',
        exposureNote: '"BPA-free" products may still contain these analogs',
    },

    // --- PFAS ---
    {
        id: 'pfas-general',
        matchPatterns: [/\bPFAS\b/i, /\bPFOS\b/i, /\bPFOA\b/i, /perfluoro/i, /polyfluoro/i],
        category: 'PFAS',
        impacts: { thyroid: -4, metabolic: -2 },
        confidence: 'moderate',
        mechanism: 'Persistent; protein binding; nuclear receptor effects; immune-metabolic pathways',
        exposureNote: 'Nonstick cookware, stain-resistant fabrics, water contamination',
    },
    {
        id: 'pfas-nonstick',
        matchPatterns: [/nonstick/i, /non-stick/i, /teflon/i, /PTFE/i],
        category: 'PFAS (nonstick proxy)',
        impacts: { thyroid: -3, metabolic: -1 },
        confidence: 'low',
        mechanism: 'PFAS-linked depending on era/formulation; degradation exposure',
        exposureNote: 'Cookware, bakeware — exposure varies by product age',
    },
    {
        id: 'pfas-stain-resistant',
        matchPatterns: [/stain.?resist/i, /water.?repell/i, /scotchgard/i],
        category: 'PFAS (stain-resistant proxy)',
        impacts: { thyroid: -2 },
        confidence: 'low',
        mechanism: 'PFAS treatment common in textiles, furniture',
        exposureNote: 'Furniture, textiles, outdoor gear',
    },

    // --- Parabens ---
    {
        id: 'paraben-strong',
        matchPatterns: [/propylparaben/i, /butylparaben/i, /isobutylparaben/i],
        category: 'Parabens (propyl/butyl)',
        impacts: { reproductive: -3 },
        confidence: 'moderate',
        mechanism: 'Weak ER agonism; longer-chain parabens have stronger estrogenic activity',
        exposureNote: 'Leave-on lotions, cosmetics',
    },
    {
        id: 'paraben-weak',
        matchPatterns: [/methylparaben/i, /ethylparaben/i],
        category: 'Parabens (methyl/ethyl)',
        impacts: { reproductive: -1 },
        confidence: 'low',
        mechanism: 'Very weak ER agonism; rapid metabolism and excretion',
        exposureNote: 'Widely used preservative in cosmetics',
    },

    // --- Triclosan ---
    {
        id: 'triclosan',
        matchPatterns: [/triclosan/i, /triclocarban/i],
        category: 'Antimicrobials',
        impacts: { thyroid: -3 },
        confidence: 'low',
        mechanism: 'Thyroid hormone transport/enzyme effects; microbial ecology disruption',
        exposureNote: 'Some antibacterial soaps, toothpaste (regulations vary by region)',
    },

    // --- UV Filters ---
    {
        id: 'oxybenzone',
        matchPatterns: [/oxybenzone/i, /benzophenone-3/i],
        category: 'UV Filters (oxybenzone)',
        impacts: { reproductive: -2, thyroid: -2 },
        confidence: 'low',
        mechanism: 'Receptor interactions; estrogen/androgen/thyroid signals in some studies',
        exposureNote: 'Sunscreens; high use patterns can raise biomarkers',
    },
    {
        id: 'octinoxate',
        matchPatterns: [/octinoxate/i, /octyl methoxycinnamate/i, /ethylhexyl methoxycinnamate/i],
        category: 'UV Filters (octinoxate)',
        impacts: { reproductive: -1, thyroid: -1 },
        confidence: 'low',
        mechanism: 'Weak estrogenic activity in some experimental systems',
        exposureNote: 'Sunscreens, moisturizers with SPF',
    },
    {
        id: 'homosalate',
        matchPatterns: [/homosalate/i],
        category: 'UV Filters (homosalate)',
        impacts: { reproductive: -1 },
        confidence: 'low',
        mechanism: 'Potential hormonal activity under review',
        exposureNote: 'Sunscreens',
    },

    // --- Pesticides ---
    {
        id: 'organochlorine',
        matchPatterns: [/organochlorine/i, /\bDDT\b/i, /\bDDE\b/i, /lindane/i, /chlordane/i],
        category: 'Pesticides (organochlorine)',
        impacts: { reproductive: -3, thyroid: -2 },
        confidence: 'moderate',
        mechanism: 'Enzyme disruption; receptor effects; oxidative stress',
        exposureNote: 'Legacy chemicals; persistent in environment',
    },
    {
        id: 'glyphosate',
        matchPatterns: [/glyphosate/i, /roundup/i],
        category: 'Pesticides (glyphosate)',
        impacts: { reproductive: -1 },
        confidence: 'low',
        mechanism: 'Debated; some endocrine signals in experimental studies',
        exposureNote: 'Dietary residues; occupational exposure higher',
    },

    // --- Flame retardants ---
    {
        id: 'flame-retardant',
        matchPatterns: [/\bPBDE\b/i, /flame.?retard/i, /polybrominated/i, /brominated/i],
        category: 'Flame Retardants (PBDEs)',
        impacts: { thyroid: -4 },
        confidence: 'moderate',
        mechanism: 'Thyroid hormone transport and receptor interference',
        exposureNote: 'Indoor dust; furniture/foam; legacy exposures persist',
    },

    // --- PVC / Vinyl ---
    {
        id: 'pvc',
        matchPatterns: [/\bPVC\b/i, /\bvinyl\b/i, /polyvinyl chloride/i],
        category: 'PVC/Vinyl (phthalate proxy)',
        impacts: { reproductive: -2 },
        confidence: 'low',
        mechanism: 'Often contains phthalate plasticizers',
        exposureNote: 'Shower curtains, food wrap, flooring',
    },

    // --- Antibacterial products ---
    {
        id: 'antibacterial-general',
        matchPatterns: [/antibacterial/i, /antimicrobial/i],
        category: 'Antibacterial products',
        impacts: { thyroid: -2 },
        confidence: 'low',
        mechanism: 'May contain triclosan-like compounds; thyroid pathway effects',
        exposureNote: 'Hand soaps, cleaning sprays',
    },

    // --- Formaldehyde ---
    {
        id: 'formaldehyde',
        matchPatterns: [/formaldehyde/i, /DMDM hydantoin/i, /diazolidinyl urea/i, /imidazolidinyl urea/i, /quaternium-15/i],
        category: 'Formaldehyde releasers',
        impacts: { metabolic: -1 },
        confidence: 'low',
        mechanism: 'Irritant; some endocrine signals in high-exposure contexts',
        exposureNote: 'Hair products, nail polish, some lotions',
    },

    // --- SLS/SLES ---
    {
        id: 'sls',
        matchPatterns: [/sodium lauryl sulfate/i, /sodium laureth sulfate/i, /\bSLS\b/, /\bSLES\b/],
        category: 'Surfactants (SLS/SLES)',
        impacts: {},
        confidence: 'low',
        mechanism: 'Primarily irritant; minimal endocrine evidence but commonly flagged',
        exposureNote: 'Shampoos, body washes, toothpaste',
    },
];

export default hazardRules;
