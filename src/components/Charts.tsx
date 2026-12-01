import { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadarController,
  RadialLinearScale,
  Tooltip,
} from 'chart.js';
import type { BudgetCategoryBreakdown, DNAScores, FairnessMetrics } from '../shared/types.ts';

Chart.register(
  RadarController,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  BarController,
  BarElement,
  CategoryScale,
  LinearScale,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend
);

interface RadarProps {
  nameA: string;
  scoresA: DNAScores;
  nameB?: string;
  scoresB?: DNAScores;
  isDark: boolean;
}

export function TravelDNARadarChart({ nameA, scoresA, nameB, scoresB, isDark }: RadarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) chartRef.current.destroy();

    const labels = ['Adventure', 'Relaxation', 'Foodie', 'Culture', 'Nature', 'Luxury'];
    const dataA = [
      scoresA.adventure,
      scoresA.relaxation,
      scoresA.food,
      scoresA.culture,
      scoresA.nature,
      scoresA.luxury,
    ];
    const datasets = [
      {
        label: nameA,
        data: dataA,
        backgroundColor: 'rgba(20, 184, 166, 0.22)',
        borderColor: '#14b8a6',
        pointBackgroundColor: '#2dd4bf',
        borderWidth: 2,
      },
    ];

    if (scoresB && nameB) {
      datasets.push({
        label: nameB,
        data: [
          scoresB.adventure,
          scoresB.relaxation,
          scoresB.food,
          scoresB.culture,
          scoresB.nature,
          scoresB.luxury,
        ],
        backgroundColor: 'rgba(56, 189, 248, 0.2)',
        borderColor: '#38bdf8',
        pointBackgroundColor: '#7dd3fc',
        borderWidth: 2,
      });
    }

    const gridColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(15, 23, 42, 0.1)';
    const textColor = isDark ? '#cbd5e1' : '#334155';

    chartRef.current = new Chart(canvasRef.current, {
      type: 'radar',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          r: {
            min: 0,
            max: 100,
            ticks: {
              stepSize: 25,
              color: textColor,
              backdropColor: 'transparent',
              font: { size: 10 },
            },
            grid: { color: gridColor },
            angleLines: { color: gridColor },
            pointLabels: {
              color: textColor,
              font: { size: 12, weight: 600 },
            },
          },
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, boxWidth: 12, padding: 16 },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [nameA, scoresA, nameB, scoresB, isDark]);

  return (
    <div className="relative h-72 w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

interface FairnessChartProps {
  fairness: FairnessMetrics;
  nameA: string;
  nameB: string;
  isDark: boolean;
}

export function FairnessComparisonChart({ fairness, nameA, nameB, isDark }: FairnessChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) chartRef.current.destroy();

    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';

    chartRef.current = new Chart(canvasRef.current, {
      type: 'bar',
      data: {
        labels: [nameA, nameB, 'Shared (Both)'],
        datasets: [
          {
            label: 'Activities Selected',
            data: [fairness.countA, fairness.countB, fairness.countBoth],
            backgroundColor: ['#14b8a6', '#38bdf8', '#818cf8'],
            borderRadius: 6,
            barThickness: 26,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: textColor },
            grid: { color: gridColor },
          },
          y: {
            ticks: { color: textColor, font: { weight: 600 } },
            grid: { display: false },
          },
        },
        plugins: {
          legend: { display: false },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [fairness, nameA, nameB, isDark]);

  return (
    <div className="relative h-52 w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

interface BudgetChartProps {
  categories: BudgetCategoryBreakdown[];
  isDark: boolean;
}

export function BudgetDoughnutChart({ categories, isDark }: BudgetChartProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    if (chartRef.current) chartRef.current.destroy();

    const textColor = isDark ? '#cbd5e1' : '#334155';

    chartRef.current = new Chart(canvasRef.current, {
      type: 'doughnut',
      data: {
        labels: categories.map((c) => c.label),
        datasets: [
          {
            data: categories.map((c) => c.perPersonUsd),
            backgroundColor: ['#14b8a6', '#0284c7', '#f59e0b', '#818cf8', '#ec4899', '#64748b'],
            borderColor: isDark ? '#0b1528' : '#ffffff',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: textColor, boxWidth: 11, padding: 12, font: { size: 11 } },
          },
        },
      },
    });

    return () => {
      chartRef.current?.destroy();
    };
  }, [categories, isDark]);

  return (
    <div className="relative h-72 w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}
