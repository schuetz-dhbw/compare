import React, { useMemo } from 'react';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Tooltip, Legend } from 'recharts';
import BaseChartComponent from '../charts/BaseChartComponent';
import useChart from '../../hooks/useChart';
import { CHART_TYPES, ANALYSIS_TYPES } from '../../constants/chartConstants';
import { calculateCriteriaAgreementData } from '../../utils/statistics/criteriaAgreementUtils';
import CustomTooltip from '../charts/CustomTooltip';

const CriteriaAgreementRadarComponent = ({ works, language }) => {
    const {
        t,
        chartColors,
        radarConfig,
        tooltipConfig
    } = useChart({
        analysisType: ANALYSIS_TYPES.DASHBOARD,
        chartType: CHART_TYPES.RADAR
    });

    // Calculate criteria agreement data
    const agreementData = useMemo(() => {
        return calculateCriteriaAgreementData(works, language);
    }, [works, language]);

    // Transform data for radar chart with color coding
    const radarData = useMemo(() => {
        return agreementData.map(item => {
            let color;
            if (item.similarity > 0.9) {
                color = chartColors.OPTIMAL; // Green for high agreement
            } else if (item.similarity > 0.6) {
                color = chartColors.MODERATE_VARIANT; // Yellow for moderate agreement
            } else {
                color = chartColors.CRITICAL; // Red for low agreement
            }

            return {
                shortName: item.shortName,
                similarity: item.similarity * 100, // Convert to percentage for radar scale
                actualSimilarity: item.similarity, // Keep original for display
                criterionKey: item.criterionKey,
                dataPoints: item.dataPoints,
                color: color
            };
        });
    }, [agreementData, chartColors]);

    // Custom tooltip formatter
    const customTooltipFormatter = (data) => {
        if (!data || !data.payload || data.payload.length === 0) return null;

        const item = data.payload[0].payload;
        return {
            title: item.shortName,
            items: [
                {
                    name: `${t('cosineSimilarity', 'dashboard')}`,
                    value: `${(item.similarity / 100).toFixed(3)}`,
                    className: ""
                },
                {
                    name: `${t('dataPoints', 'dashboard') || 'Data Points'}`,
                    value: item.dataPoints,
                    className: ""
                }
            ]
        };
    };

    if (!radarData || radarData.length === 0) {
        return <div className="no-data-message">{t('noDataAvailable', 'errors')}</div>;
    }

    return (
        <div className="component-container">
            <h4 className="subtitle">
                {t('criteriaAgreementRadar', 'dashboard') || 'Criteria Agreement Analysis'}
            </h4>

            <div className="interpretation-box">
                <div className="interpretation-content">
                    {t('criteriaAgreementDescription', 'dashboard') ||
                        'This radar chart shows the cosine similarity for each criterion across all works. Values closer to 1 indicate higher agreement between AI and Human evaluations for that criterion.'}
                </div>
            </div>

            {/* Color Legend */}
            <div className="legend-container" style={{ marginBottom: 'var(--space-md)' }}>
                <div className="legend-item">
                    <span className="legend-color" style={{ backgroundColor: chartColors.OPTIMAL }}></span>
                    <span>{t('excellent', 'metricsQuality')} (≥0.9)</span>
                </div>
                <div className="legend-item">
                    <span className="legend-color" style={{ backgroundColor: chartColors.MODERATE }}></span>
                    <span>{t('moderate', 'metricsQuality')} (0.6-0.9)</span>
                </div>
                <div className="legend-item">
                    <span className="legend-color" style={{ backgroundColor: chartColors.CRITICAL }}></span>
                    <span>{t('poor', 'metricsQuality')} (&lt;0.6)</span>
                </div>
            </div>


            <BaseChartComponent height={400}>
                <RadarChart
                    data={radarData}
                    outerRadius="75%"
                    margin={{ top: 50, right: 120, bottom: 50, left: 120 }}
                >
                    <PolarGrid />
                    <PolarAngleAxis
                        dataKey="shortName"
                        tick={(props) => {
                            const { payload, x, y, textAnchor } = props;
                            // Calculate position further outside
                            const centerX = 250; // Approximate center of chart
                            const centerY = 200; // Approximate center of chart
                            const angle = Math.atan2(y - centerY, x - centerX);
                            const distance = 50; // Extra distance to push labels out
                            const newX = x + Math.cos(angle);
                            const newY = y + Math.sin(angle) * distance;

                            return (
                                <text
                                    x={newX}
                                    y={newY}
                                    textAnchor={textAnchor}
                                    fontSize="10"
                                    fill="currentColor"
                                >
                                    {payload.value}
                                </text>
                            );
                        }}
                    />
                    <PolarRadiusAxis
                        angle={90}
                        domain={[0, 100]}
                        tick={{ fontSize: 8 }}
                        tickFormatter={(value) => `${(value/100).toFixed(1)}`}
                    />
                    <Tooltip
                        content={<CustomTooltip
                            formatter={customTooltipFormatter}
                        />}
                    />
                    <Legend />
                    <Radar
                        name={t('agreement', 'dashboard') || 'Agreement'}
                        dataKey="similarity"
                        stroke={chartColors.QUINARY}
                        strokeWidth={2}
                        fill={chartColors.QUINARY}
                        fillOpacity={0.1}
                        dot={(props) => {
                            const { payload, cx, cy, index } = props;
                            if (!payload || index === undefined) return null;

                            // Get the data item from our radarData array using the index
                            const dataItem = radarData[index];
                            if (!dataItem) return null;

                            return (
                                <g>
                                    {/* Colored dot */}
                                    <circle
                                        cx={cx}
                                        cy={cy}
                                        r={6}
                                        fill={dataItem.color}
                                        stroke="white"
                                        strokeWidth={2}
                                    />
                                    {/* Value label */}
                                    <text
                                        x={cx - 15}
                                        y={cy - 10}
                                        textAnchor="start"
                                        fontSize="9"
                                        fontWeight="bold"
                                        fill={dataItem.color}
                                        style={{ textShadow: '1px 1px 1px rgba(255,255,255,0.8)' }}
                                    >
                                        {dataItem.actualSimilarity.toFixed(2)}
                                    </text>
                                </g>
                            );
                        }}
                    />
                </RadarChart>
            </BaseChartComponent>

            {/* Summary table */}
            <div className="table-container" style={{ marginTop: 'var(--space-lg)' }}>
                <table className="data-table">
                    <thead>
                    <tr>
                        <th>{t('criterion', 'tableHeaders')}</th>
                        <th>{t('cosineSimilarity', 'dashboard')}</th>
                        <th>{t('dataPoints', 'dashboard') || 'Data Points'}</th>
                        <th>{t('agreementLevel', 'dashboard')}</th>
                    </tr>
                    </thead>
                    <tbody>
                    {agreementData.map((item, index) => {
                        let agreementLevel, levelColor;
                        if (item.similarity > 0.9) {
                            agreementLevel = t('excellent', 'metricsQuality');
                            levelColor = chartColors.OPTIMAL;
                        } else if (item.similarity > 0.8) {
                            agreementLevel = t('good', 'metricsQuality');
                            levelColor = chartColors.MODERATE;
                        } else if (item.similarity > 0.6) {
                            agreementLevel = t('moderate', 'metricsQuality');
                            levelColor = chartColors.MODERATE;
                        } else {
                            agreementLevel = t('poor', 'metricsQuality');
                            levelColor = chartColors.CRITICAL;
                        }

                        return (
                            <tr key={item.criterionKey} className={index % 2 === 0 ? 'even-row' : 'odd-row'}>
                                <td>{item.shortName}</td>
                                <td style={{ fontWeight: 'bold', color: levelColor }}>
                                    {item.similarity.toFixed(3)}
                                </td>
                                <td>{item.dataPoints}</td>
                                <td style={{ color: levelColor, fontWeight: 'bold' }}>
                                    {agreementLevel}
                                </td>
                            </tr>
                        );
                    })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default React.memo(CriteriaAgreementRadarComponent);