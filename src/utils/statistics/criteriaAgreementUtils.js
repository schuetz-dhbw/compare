import { calculateCosineSimilarity } from '../dataTransformers/mathUtils';

/**
 * Calculates cosine similarity for each criterion across all works
 * @param {Array} works - Array of all works
 * @param {string} language - Current language for translations
 * @returns {Array} Array of objects with criterion data and similarity values
 */
export const calculateCriteriaAgreementData = (works, language) => {
    if (!works || works.length === 0) return [];

    // Get all unique criteria keys
    const allCriteriaKeys = new Set();
    works.forEach(work => {
        if (work.criteriaKeys && Array.isArray(work.criteriaKeys)) {
            work.criteriaKeys.forEach(key => allCriteriaKeys.add(key));
        }
    });

    const criteriaArray = Array.from(allCriteriaKeys);

    return criteriaArray.map(criterionKey => {
        const aiScores = [];
        const humanScores = [];

        // Collect all scores for this criterion across all works
        works.forEach(work => {
            const criterionIndex = work.criteriaKeys?.indexOf(criterionKey);
            if (criterionIndex !== -1 && criterionIndex !== undefined) {
                if (work.aiScores?.[criterionIndex] !== undefined &&
                    work.humanScores?.[criterionIndex] !== undefined) {
                    aiScores.push(work.aiScores[criterionIndex]);
                    humanScores.push(work.humanScores[criterionIndex]);
                }
            }
        });

        // Calculate cosine similarity for this criterion
        const similarity = aiScores.length > 1 ?
            calculateCosineSimilarity(aiScores, humanScores) : 0;

        // Get translated label - find a work that has this criterion for label lookup
        let translatedLabel = criterionKey;
        for (const work of works) {
            const criterionIndex = work.criteriaKeys?.indexOf(criterionKey);
            if (criterionIndex !== -1 && work.criteriaShortLabels?.[criterionIndex]) {
                translatedLabel = work.criteriaShortLabels[criterionIndex];
                break;
            }
        }

        return {
            criterionKey,
            shortName: translatedLabel,
            similarity: Math.max(0, similarity), // Ensure non-negative
            dataPoints: aiScores.length,
            aiScores,
            humanScores
        };
    }).filter(item => item.dataPoints > 1) // Only include criteria with multiple data points
        .sort((a, b) => b.similarity - a.similarity); // Sort by similarity descending
};