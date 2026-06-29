"use client";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

type Point = { date: string; weight: number; bodyFat?: number | null; bmi?: number | null };

export function WeightChart({
  data,
  targetWeight,
  mode = "weight",
}: {
  data: Point[];
  targetWeight?: number | null;
  mode?: "weight" | "bodyFat" | "bmi";
}) {
  const sorted = [...data].sort((a, b) => a.date.localeCompare(b.date));
  const labels = sorted.map((d) => d.date.slice(5));

  const values =
    mode === "bodyFat"
      ? sorted.map((d) => d.bodyFat ?? null)
      : mode === "bmi"
        ? sorted.map((d) => d.bmi ?? null)
        : sorted.map((d) => d.weight);

  const chartData = {
    labels,
    datasets: [
      {
        label: mode === "bodyFat" ? "体脂肪率(%)" : mode === "bmi" ? "BMI" : "体重(kg)",
        data: values,
        borderColor: "#7fb8f5",
        backgroundColor: "rgba(163, 216, 255, 0.22)",
        fill: true,
        tension: 0.35,
        pointRadius: 3.2,
        pointHoverRadius: 4.5,
        pointBorderWidth: 1.5,
        pointBackgroundColor: "#ffffff",
        pointBorderColor: "#7fb8f5",
      },
      ...(targetWeight && mode === "weight"
        ? [
            {
              label: "目標体重",
              data: labels.map(() => targetWeight),
              borderColor: "#d6b9ff",
              borderDash: [6, 4] as number[],
              pointRadius: 0,
              fill: false,
            },
          ]
        : []),
    ],
  };

  return (
    <div className="rb-chart-wrap h-64 w-full min-w-0 max-w-full md:h-80">
      <Line
        data={chartData}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#6d85a8",
                boxWidth: 14,
                boxHeight: 8,
                useBorderRadius: true,
                borderRadius: 999,
              },
            },
            tooltip: {
              backgroundColor: "rgba(255,255,255,0.92)",
              titleColor: "#4f688a",
              bodyColor: "#5e7698",
              borderColor: "rgba(193, 220, 255, 0.9)",
              borderWidth: 1,
              padding: 10,
              displayColors: true,
            },
          },
          scales: {
            x: {
              ticks: { color: "#8ca2bf" },
              grid: { color: "rgba(188,214,242,0.45)" },
              border: { color: "rgba(188,214,242,0.55)" },
            },
            y: {
              beginAtZero: false,
              ticks: { color: "#8ca2bf" },
              grid: { color: "rgba(188,214,242,0.35)" },
              border: { color: "rgba(188,214,242,0.55)" },
            },
          },
        }}
      />
    </div>
  );
}
