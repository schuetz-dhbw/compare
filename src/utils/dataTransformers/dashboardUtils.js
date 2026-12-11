import {calculateMean, calculateStdDev} from '../dataUtils';
import {DATA_KEYS} from '../../constants/chartConstants';
import {createCalculationCache, generateCacheKey, getFromCacheOrCompute} from './cacheUtils';
import {calculateCosineSimilarity} from "./mathUtils";

// Einheitlicher Cache mit derselben Struktur wie andere Komponenten
const dashboardCache = createCalculationCache();

/**
 * Berechnet aggregierte Metriken für alle Arbeiten
 * @param {Array} works - Alle Arbeiten
 * @returns {Object} Aggregierte Metriken
 */
export const calculateAggregatedMetrics = (works) => {
    const cacheKey = generateCacheKey({ key: 'dashboard_metrics' });

    return getFromCacheOrCompute(dashboardCache.statistics, cacheKey, () => {
        // Globale Metriken
        const aiGrades = works.map(work => work.aiGrade);
        const humanGrades = works.map(work => work.humanGrade);
        const gradeDifferences = works.map(work => Math.abs(work.aiGrade - work.humanGrade));

        // Arbeitstypen zählen
        const analyticalWorks = works.filter(work => work.typeKey === 'analytic').length;
        const constructiveWorks = works.filter(work => work.typeKey === 'constructive').length;

        // Durchschnittliche Bewertungen für jedes Kriterium über alle Arbeiten
        const criteriaMap = new Map();

        works.forEach(work => {
            work.criteriaKeys.forEach((key, index) => {
                if (!criteriaMap.has(key)) {
                    criteriaMap.set(key, {
                        [DATA_KEYS.AI]: [],
                        [DATA_KEYS.HUMAN]: [],
                        aiWeights: [],
                        humanWeights: [],
                        [DATA_KEYS.DIFF]: []
                    });
                }

                const data = criteriaMap.get(key);
                data[DATA_KEYS.AI].push(work.aiScores[index]);
                data[DATA_KEYS.HUMAN].push(work.humanScores[index]);
                data.aiWeights.push(work.aiWeights[index]);
                data.humanWeights.push(work.humanWeights[index]);
                data[DATA_KEYS.DIFF].push(Math.abs(work.aiScores[index] - work.humanScores[index]));
            });
        });

        // Durchschnittliche Kriterien-Werte berechnen
        const criteriaAverages = [];
        criteriaMap.forEach((data, key) => {
            criteriaAverages.push({
                key,
                [DATA_KEYS.AI]: calculateMean(data[DATA_KEYS.AI]),
                [DATA_KEYS.HUMAN]: calculateMean(data[DATA_KEYS.HUMAN]),
                [DATA_KEYS.DIFF]: calculateMean(data[DATA_KEYS.DIFF]),
                aiWeightAvg: calculateMean(data.aiWeights),
                humanWeightAvg: calculateMean(data.humanWeights),
                [DATA_KEYS.COUNT]: data[DATA_KEYS.AI].length
            });
        });

        // Nach Differenz sortieren (absteigend)
        criteriaAverages.sort((a, b) => b[DATA_KEYS.DIFF] - a[DATA_KEYS.DIFF]);

        return {
            summary: {
                workCount: works.length,
                avgAiGrade: calculateMean(aiGrades),
                avgHumanGrade: calculateMean(humanGrades),
                avgGradeDifference: calculateMean(gradeDifferences),
                maxGradeDifference: Math.max(...gradeDifferences),
                minGradeDifference: Math.min(...gradeDifferences),
                stdDevAiGrade: calculateStdDev(aiGrades),
                stdDevHumanGrade: calculateStdDev(humanGrades),
                minAiGrade: Math.min(...aiGrades),
                maxAiGrade: Math.max(...aiGrades),
                minHumanGrade: Math.min(...humanGrades),
                maxHumanGrade: Math.max(...humanGrades),
                analyticalWorks,
                constructiveWorks,
                analyticalWorksPercentage: Math.round((analyticalWorks / works.length) * 100),
                constructiveWorksPercentage: Math.round((constructiveWorks / works.length) * 100)
            },
            criteriaAverages,
            // Gruppieren nach Arbeitstyp
            byType: groupMetricsByType(works)
        };
    });
};

/**
 * Gruppiert Metriken nach Arbeitstyp
 * @param {Array} works - Alle Arbeiten
 * @returns {Array} - Gruppierte Daten nach Typ
 */
export const groupMetricsByType = (works) => {
    const typeMap = new Map();

    works.forEach(work => {
        if (!typeMap.has(work.typeKey)) {
            typeMap.set(work.typeKey, {
                aiGrades: [],
                humanGrades: [],
                differences: []
            });
        }

        const data = typeMap.get(work.typeKey);
        data.aiGrades.push(work.aiGrade);
        data.humanGrades.push(work.humanGrade);
        data.differences.push(Math.abs(work.aiGrade - work.humanGrade));
    });

    const result = [];
    typeMap.forEach((data, type) => {
        result.push({
            type,
            [DATA_KEYS.AI]: calculateMean(data.aiGrades),
            [DATA_KEYS.HUMAN]: calculateMean(data.humanGrades),
            [DATA_KEYS.DIFF]: calculateMean(data.differences),
            [DATA_KEYS.COUNT]: data.aiGrades.length
        });
    });

    return result;
};

/**
 * Generiert BoxPlot-Daten für Noten
 * @param {Array} works - Alle Arbeiten
 * @returns {Object} - Daten für BoxPlot
 */
export const generateGradeBoxPlotData = (works) => {
    const cacheKey = generateCacheKey({ key: 'grade_boxplot' });

    return getFromCacheOrCompute(dashboardCache.statistics, cacheKey, () => {
        const aiGrades = works.map(work => work.aiGrade);
        const humanGrades = works.map(work => work.humanGrade);

        return [
            {
                name: 'AI',
                min: Math.min(...aiGrades),
                q1: calculateQuantile(aiGrades, 0.25),
                median: calculateQuantile(aiGrades, 0.5),
                q3: calculateQuantile(aiGrades, 0.75),
                max: Math.max(...aiGrades)
            },
            {
                name: 'Human',
                min: Math.min(...humanGrades),
                q1: calculateQuantile(humanGrades, 0.25),
                median: calculateQuantile(humanGrades, 0.5),
                q3: calculateQuantile(humanGrades, 0.75),
                max: Math.max(...humanGrades)
            }
        ];
    });
};

/**
 * Berechnet Daten für Violin-Plot der Notenverteilung
 * @param {Array} works - Alle Arbeiten
 * @returns {Object} - Violin-Plot Daten
 */
export const generateViolinPlotData = (works) => {
    const cacheKey = generateCacheKey({ key: 'violin_plot' });

    return getFromCacheOrCompute(dashboardCache.statistics, cacheKey, () => {
        const aiGrades = works.map(work => work.aiGrade);
        const humanGrades = works.map(work => work.humanGrade);

        // Bereich bestimmen (Min bis Max mit etwas Buffer)
        const min = Math.floor(Math.min(...aiGrades, ...humanGrades));
        const max = Math.ceil(Math.max(...aiGrades, ...humanGrades));

        // Bins für die Dichteverteilung erstellen
        const binCount = 10;
        const binSize = (max - min) / binCount;

        // Histogramm Funktion
        const createHistogram = (values) => {
            const histogram = Array(binCount).fill(0);
            values.forEach(value => {
                const binIndex = Math.min(binCount - 1, Math.floor((value - min) / binSize));
                histogram[binIndex]++;
            });

            // Normalisieren für die Darstellung
            const maxCount = Math.max(...histogram);
            return histogram.map(count => count / maxCount);
        };

        // BoxPlot-Statistiken mitliefern (wiederverwenden was wir schon haben)
        const boxPlotData = generateGradeBoxPlotData(works);

        return {
            aiDensity: createHistogram(aiGrades),
            humanDensity: createHistogram(humanGrades),
            aiStats: boxPlotData[0],
            humanStats: boxPlotData[1],
            min,
            max,
            binCount,
            aiGrades: aiGrades,
            humanGrades: humanGrades
        };
    });
};

/**
 * Generiert Daten für Parallel Coordinate Plot
 * @param {Array} translatedWorks - Übersetzte Arbeiten
 * @returns {Array} - Daten für Parallel Coordinate Plot
 */
export const generateParallelCoordinateData = (translatedWorks) => {

        return translatedWorks.map(work => ({
            id: work.key,
            title: work.title || work.key,
            aiGrade: work.aiGrade,
            humanGrade: work.humanGrade,
            // Differenz für Farbkodierung
            difference: Math.abs(work.aiGrade - work.humanGrade)
        }));
};

/**
 * Mittlere Ränge (1 = kleinster Wert); Bindungen erhalten den Durchschnittsrang.
 * @param {number[]} values
 * @returns {number[]}
 */
const averageRanks = (values) => {
    const order = values.map((v, i) => i).sort((a, b) => values[a] - values[b]);
    const ranks = new Array(values.length);
    let i = 0;
    while (i < order.length) {
        let j = i;
        while (j + 1 < order.length && values[order[j + 1]] === values[order[i]]) j++;
        const rank = (i + j) / 2 + 1;
        for (let k = i; k <= j; k++) ranks[order[k]] = rank;
        i = j + 1;
    }
    return ranks;
};

/**
 * Pearson-Korrelation zweier gleich langer Arrays
 */
const pearsonCorrelation = (a, b) => {
    const n = a.length;
    const meanA = a.reduce((s, x) => s + x, 0) / n;
    const meanB = b.reduce((s, x) => s + x, 0) / n;
    let cov = 0, varA = 0, varB = 0;
    for (let i = 0; i < n; i++) {
        cov += (a[i] - meanA) * (b[i] - meanB);
        varA += (a[i] - meanA) ** 2;
        varB += (b[i] - meanB) ** 2;
    }
    return varA && varB ? cov / Math.sqrt(varA * varB) : 0;
};

/**
 * Berechnet Rangdaten für alle Arbeiten
 * @param {Array} works - Alle Arbeiten
 * @param translatedWorks - Übersetzte Arbeiten
 * @param {string} language - Aktuelle Sprache (Teil des Cache-Keys, da Titel übersetzt sind)
 * @returns {Object} - Rangdaten und Korrelation
 */
export const calculateRankAnalysis = (works, translatedWorks, language) => {
    const cacheKey = generateCacheKey({ key: 'rank_analysis' }, null, language);

    return getFromCacheOrCompute(dashboardCache.statistics, cacheKey, () => {
        // Erstelle Map für Titel-Lookup
        const titleMap = new Map();
        if (translatedWorks && translatedWorks.length) {
            translatedWorks.forEach(work => {
                titleMap.set(work.key, work.title);
            });
        }

        // Ränge zuweisen (1 = beste Note). Gleiche Noten erhalten den mittleren Rang,
        // damit das Ergebnis nicht von der Reihenfolge der Arbeiten abhängt.
        const aiRanks = averageRanks(works.map(w => w.aiGrade));
        const humanRanks = averageRanks(works.map(w => w.humanGrade));

        const ranks = works.map((work, i) => {
            const aiRank = aiRanks[i];
            const humanRank = humanRanks[i];
            const rankDiff = aiRank - humanRank;

            return {
                key: work.key,
                // Übersetzte Titel verwenden, wenn verfügbar
                title: titleMap.get(work.key) || work.title || work.key,
                aiGrade: work.aiGrade,
                humanGrade: work.humanGrade,
                aiRank,
                humanRank,
                rankDiff,
                absDiff: Math.abs(rankDiff)
            };
        });

        // Spearman-Rangkorrelation als Pearson-Korrelation der (mittleren) Ränge.
        // Bei Bindungen ist das die korrekte Form; ohne Bindungen identisch mit
        // ρ = 1 - (6 * Σd²) / (n * (n² - 1)).
        const spearmanCoefficient = pearsonCorrelation(aiRanks, humanRanks);

        // Sortieren nach absoluter Rangdifferenz für Visualisierung
        const sortedByDiff = [...ranks].sort((a, b) => b.absDiff - a.absDiff);

        return {
            ranks,
            topDifferenceItems: sortedByDiff.slice(0, 10), // Top 10 mit größten Differenzen
            spearmanCoefficient,
            // Interpretation der Korrelation
            correlationStrength:
                Math.abs(spearmanCoefficient) > 0.8 ? 'strong' :
                    Math.abs(spearmanCoefficient) > 0.5 ? 'moderate' : 'weak'
        };
    });
};

/**
 * Berechnet Quantile für ein Array
 * @param {Array} values - Numerische Werte
 * @param {number} q - Quantil (0-1)
 * @returns {number} - Berechnetes Quantil
 */
const calculateQuantile = (values, q) => {
    const sorted = [...values].sort((a, b) => a - b);
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;

    if (sorted[base + 1] !== undefined) {
        return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
    } else {
        return sorted[base];
    }
};

/**
 * Berechnet Ähnlichkeitsdaten für alle Arbeiten
 * @param {Array} works - Alle Arbeiten
 * @returns {Array} - Ähnlichkeitsdaten sortiert nach Ähnlichkeit
 */
export const calculateSimilarityData = (works) => {
    const cacheKey = generateCacheKey({ key: 'similarity_data' });

    return getFromCacheOrCompute(dashboardCache.statistics, cacheKey, () => {
        return works.map(work => {
            const similarity = calculateCosineSimilarity(work.aiScores, work.humanScores);
            return {
                key: work.key,
                title: work.title || work.key,
                similarity: similarity,
                // Normalisierte Similarity für die Darstellung (0-100%)
                value: similarity * 100,
                // Eine vereinfachte Kategorisierung der Ähnlichkeit
                category: similarity > 0.95 ? 'high' : (similarity > 0.9 ? 'medium' : 'low')
            };
        }).sort((a, b) => b.similarity - a.similarity); // Sortieren nach Ähnlichkeit (absteigend)
    });
};