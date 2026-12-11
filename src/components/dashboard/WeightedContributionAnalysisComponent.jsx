import React, { useMemo } from 'react';
import { BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, Cell } from 'recharts';
import BaseChartComponent from '../charts/BaseChartComponent';
import useChart from '../../hooks/useChart';
import { CHART_TYPES, ANALYSIS_TYPES } from '../../constants/chartConstants';
import { getDifferenceColor } from '../../utils/chartUtils';

const WeightedContributionAnalysisComponent = ({ works, translatedWorks }) => {
    const {
        t,
        chartDimensions,
        chartColors,
        commonChartConfig,
        defaultLegendProps,
        formatValue
    } = useChart({
        analysisType: ANALYSIS_TYPES.DASHBOARD,
        chartType: CHART_TYPES.BAR
    });

    // Calculate weighted contribution differences per criterion
    const contributionData = useMemo(() => {
        if (!works || works.length === 0) return [];

        // Create title lookup map
        const titleMap = new Map();
        if (translatedWorks && translatedWorks.length) {
            translatedWorks.forEach(work => {
                titleMap.set(work.key, work.title);
            });
        }

        const criteriaMap = new Map();

        // Process each work
        works.forEach(work => {
            work.criteriaKeys.forEach((key, index) => {
                if (!criteriaMap.has(key)) {
                    criteriaMap.set(key, {
                        aiContributions: [],
                        humanContributions: [],
                        contributionDifferences: []
                    });
                }

                const data = criteriaMap.get(key);

                // Calculate weighted contribution for each evaluator
                const aiContribution = work.aiScores[index] * work.aiWeights[index];
                const humanContribution = work.humanScores[index] * work.humanWeights[index];
                const contributionDiff = Math.abs(aiContribution - humanContribution);

                data.aiContributions.push(aiContribution);
                data.humanContributions.push(humanContribution);
                data.contributionDifferences.push(contributionDiff);
            });
        });

        // Calculate averages and create chart data
        const chartData = [];
        criteriaMap.forEach((data, key) => {
            const avgAiContribution = data.aiContributions.reduce((sum, val) => sum + val, 0) / data.aiContributions.length;
            const avgHumanContribution = data.humanContributions.reduce((sum, val) => sum + val, 0) / data.humanContributions.length;
            const avgContributionDiff = data.contributionDifferences.reduce((sum, val) => sum + val, 0) / data.contributionDifferences.length;

            chartData.push({
                key,
                name: t(key, 'works.criteriaLabels'),
                aiContribution: avgAiContribution,
                humanContribution: avgHumanContribution,
                contributionDifference: avgContributionDiff,
                count: data.aiContributions.length
            });
        });

        // Sort by contribution difference (descending)
        return chartData.sort((a, b) => b.contributionDifference - a.contributionDifference);
    }, [works, translatedWorks, t]);

    if (!contributionData.length) {
        return <div className="no-data-message">{t('noDataAvailable', 'errors')}</div>;
    }

    // Find top 3 criteria with highest contribution differences
    const topCriteria = contributionData.slice(0, 3);

    return (
        <div className="component-container">
            <h4 className="subtitle">{t('weightedContributionAnalysis', 'dashboard') || 'Weighted Contribution Analysis'}</h4>

            <div className="interpretation-box">
                <div className="interpretation-content">
                    {t('weightedContributionDescription', 'dashboard') ||
                        'This analysis shows the average weighted contribution (score × weight) of each criterion to final grades. Higher contribution differences indicate criteria that most influence grade disagreements between AI and human evaluators.'}
                </div>
            </div>

            {/* Top 3 Summary */}
            <div className="component-grid grid-3-cols" style={{ marginBottom: 'var(--space-lg)' }}>
                {topCriteria.map((criterion, index) => (
                    <div key={criterion.key} className="info-box">
                        <div className="data-label">#{index + 1} {criterion.name}</div>
                        <div className="data-value" style={{ color: getDifferenceColor(criterion.contributionDifference * 100, chartColors) }}>
                            {formatValue(criterion.contributionDifference)}
                        </div>
                        <div className="item-description">
                            {t('avgContributionDiff', 'dashboard') || 'Avg. Contribution Difference'}
                        </div>
                    </div>
                ))}
            </div>

            {/* Bar Chart */}
            <BaseChartComponent height={chartDimensions.height * 2}>
                <BarChart
                    data={contributionData}
                    margin={commonChartConfig.margin}
                    layout="vertical"
                >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 10 }} />
                    <Tooltip
                        formatter={(value, name) => [
                            formatValue(value),
                            name === 'aiContribution' ? t('ai', 'labels') + ' ' + t('avgContribution', 'dashboard') :
                                name === 'humanContribution' ? t('human', 'labels') + ' ' + t('avgContribution', 'dashboard') :
                                    t('avgContributionDiff', 'dashboard')
                        ]}
                    />
                    <Legend {...defaultLegendProps} />
                    <Bar dataKey="aiContribution" name={t('ai', 'labels') + ' ' + (t('contribution', 'dashboard') || 'Contribution')} fill={chartColors.PRIMARY} />
                    <Bar dataKey="humanContribution" name={t('human', 'labels') + ' ' + (t('contribution', 'dashboard') || 'Contribution')} fill={chartColors.SECONDARY} />
                    <Bar dataKey="contributionDifference" name={t('contributionDifference', 'dashboard') || 'Contribution Difference'}>
                        {contributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={getDifferenceColor(entry.contributionDifference * 100, chartColors)} />
                        ))}
                    </Bar>
                </BarChart>
            </BaseChartComponent>

            {/* Detailed Table */}
            <h5 className="subtitle" style={{ marginTop: 'var(--space-lg)' }}>
                {t('detailedContributionAnalysis', 'dashboard') || 'Detailed Contribution Analysis'}
            </h5>
            <div className="table-container">
                <table className="data-table">
                    <thead>
                    <tr>
                        <th>{t('criterion', 'tableHeaders')}</th>
                        <th>{t('ai', 'labels')} {t('avgContribution', 'dashboard') || 'Avg. Contribution'}</th>
                        <th>{t('human', 'labels')} {t('avgContribution', 'dashboard') || 'Avg. Contribution'}</th>
                        <th>{t('contributionDifference', 'dashboard') || 'Contribution Difference'}</th>
                        <th>{t('count', 'tableHeaders')}</th>
                    </tr>
                    </thead>
                    <tbody>
                    {contributionData.map((item, index) => (
                        <tr key={item.key} className={index % 2 === 0 ? 'even-row' : 'odd-row'}>
                            <td>{item.name}</td>
                            <td style={{ color: chartColors.PRIMARY, fontWeight: 'bold' }}>
                                {formatValue(item.aiContribution)}
                            </td>
                            <td style={{ color: chartColors.SECONDARY, fontWeight: 'bold' }}>
                                {formatValue(item.humanContribution)}
                            </td>
                            <td style={{
                                color: getDifferenceColor(item.contributionDifference * 100, chartColors),
                                fontWeight: 'bold'
                            }}>
                                {formatValue(item.contributionDifference)}
                            </td>
                            <td>{item.count}</td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default React.memo(WeightedContributionAnalysisComponent);